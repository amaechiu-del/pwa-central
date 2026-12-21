import {createAcademyPathway} from "./academy-pathways.js";
import {selectVerifiedSources} from "./source-registry.js";

const text = value => typeof value === "string" && value.trim() === value && value.length > 0 && value.length <= 200;
const hash = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const safeUrl = value => {
  try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password && !u.port && !u.hash && !u.search && u.href === value; }
  catch { return false; }
};

// Trusted host only: records must come from the review store, never from lesson
// content, public API input or a fetched document. No network calls or writes.
export async function compileApprovedSourceRegistry({policy,candidateDocument,reviewRecords=[],authorizeReview,readApprovedBytes,cryptoProvider=globalThis.crypto,now=new Date()}={}){
  if(policy?.standard!=="DEIS" || candidateDocument?.standard!=="DEIS" ||
     candidateDocument.automaticPublication!==false || !Array.isArray(candidateDocument.candidates) ||
     !Array.isArray(reviewRecords) || candidateDocument.candidates.length>500 || reviewRecords.length>500)
    throw Error("Invalid source review configuration");
  const candidates=new Map();
  for(const row of candidateDocument.candidates){
    if(!text(row?.id)||candidates.has(row.id)||row.status!=="candidate"||row.verifiedBy!==null||
       row.verifiedAt!==null||row.sha256!==null||row.officialRequirements!==null||row.publicationAllowed!==false)
      throw Error("Invalid discovery record");
    candidates.set(row.id,structuredClone(row));
  }
  if(!reviewRecords.length)return [];
  if(typeof authorizeReview!=="function"||typeof readApprovedBytes!=="function"||
     !cryptoProvider?.subtle||!Number.isFinite(now?.getTime()))throw Error("Trusted review adapters required");
  const seen=new Set(),rows=[];
  for(const input of reviewRecords){
    const review=structuredClone(input);
    const row=candidates.get(review?.candidateId),s=review?.scope;
    if(!row||seen.has(row.id)||row.admissionRole!=="reviewable-document"||!safeUrl(row.url)||
       review.status!=="approved"||review.authorityId!==row.authorityId||review.region!==row.region||
       review.url!==row.url||!text(review.reviewedBy)||!hash(review.documentSha256)||
       !Number.isFinite(Date.parse(review.reviewedAt))||Date.parse(review.reviewedAt)>now.getTime()||
       !policy.regions?.includes(row.region)||!policy.authorities?.some(a=>a.id===row.authorityId))
      throw Error("Source approval evidence required");
    const allowed=row.allowedScope;
    if(!s||!allowed||s.academy!==allowed.academy||s.country!==allowed.country||
       !allowed.levels?.includes(s.qualification)||!text(s.subject))
      throw Error("Review scope outside candidate applicability");
    createAcademyPathway({academy:s.academy,authority:row.authorityId,level:s.qualification,subject:s.subject,country:s.country});
    const scope={academy:s.academy,country:s.country,qualification:s.qualification,subject:s.subject};
    if(await authorizeReview({candidate:structuredClone(row),review:structuredClone(review),scope:structuredClone(scope)})!==true)
      throw Error("Reviewer not authorized");
    const bytes=await readApprovedBytes({candidateId:row.id,sha256:review.documentSha256});
    if(!(bytes instanceof Uint8Array)||bytes.byteLength<1||bytes.byteLength>20*1024*1024)
      throw Error("Approved document bytes required");
    const digest=Array.from(new Uint8Array(await cryptoProvider.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
    if(digest!==review.documentSha256)throw Error("Approved document digest mismatch");
    seen.add(row.id);
    rows.push({id:row.id,authorityId:row.authorityId,region:row.region,url:row.url,status:"verified",
      verifiedBy:review.reviewedBy,verifiedAt:review.reviewedAt,baselineSha256:digest,scope,
      officialRequirements:null,publicationAllowed:false});
  }
  const verified=selectVerifiedSources(policy,rows);
  if(verified.length!==rows.length)throw Error("Review outside DEIS policy");
  return verified;
}

// Build a registry loader for the existing durable scheduler. Does not activate
// monitoring or grant permissions; authorization and archive are host-owned.
export function createAuthorizedSourceRegistryLoader({loadPolicy,loadCandidateDocument,loadReviewRecords,authorizeReview,readApprovedBytes}={}){
  if([loadPolicy,loadCandidateDocument,loadReviewRecords,authorizeReview,readApprovedBytes].some(fn=>typeof fn!=="function"))
    throw Error("Trusted review adapters required");
  return async env=>compileApprovedSourceRegistry({
    policy:await loadPolicy(env),candidateDocument:await loadCandidateDocument(env),
    reviewRecords:await loadReviewRecords(env),
    authorizeReview:args=>authorizeReview({env,...args}),
    readApprovedBytes:args=>readApprovedBytes({env,...args})
  });
}
