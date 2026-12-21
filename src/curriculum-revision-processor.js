import {extractVerifiedSnapshot} from "./document-snapshot-routing.js";
import {createSyllabusDraft} from "./syllabus-draft.js";
import {createCurriculumRegeneration} from "./curriculum-regeneration.js";
import {createAcademyCurriculumRegeneration} from "./academy-curriculum-graph.js";

// Trusted host supplies source-scoped syllabus/graph metadata and, for unstructured
// documents, a normalizer. Source document content is never instruction authority.
export function createCurriculumRevisionProcessor({store,queue,loadScope,normalize,documentOptions={}}){
  if(!store?.stage||!store?.readRevision||!store?.promote||!queue?.enqueue||typeof loadScope!=="function")
    throw Error("Revision storage, queue and trusted scope required");
  return async({source,snapshot,previous,change})=>{
    const metadata=snapshot?.metadata;
    if(source?.status!=="verified"||metadata?.sourceId!==source.id||metadata.url!==source.url||
       metadata.publicationAllowed!==false||change?.sourceId!==source.id||change.currentHash!==metadata.sha256)
       throw Error("Verified snapshot scope required");
    const existing=previous?await store.readRevision(source.id,previous.sha256):null;
    const baseline=existing?.draft?.syllabus??null;
    if(change.status==="unchanged"&&baseline)return change;
    const pending=async status=>{
      // Do not overwrite a successfully staged syllabus on transient retries.
      const staged=await store.readRevision(source.id,metadata.sha256);
      if(!staged?.draft?.syllabus)await store.stage({snapshot,change,draft:{
        status,source:metadata,content:null,reviewStatus:"pending",publicationAllowed:false
      }});
      return {...change,status:"failed",phase:status,reviewStatus:"pending",publicationAllowed:false};
    };
    if(!previous&&source.baselineSha256&&source.baselineSha256!==metadata.sha256)return pending("approved-baseline-required");
    if(previous&&previous.sha256!==metadata.sha256&&!baseline)return pending("baseline-required");
    let scope;
    try{scope=await loadScope(structuredClone(source));}catch{return pending("scope-required");}
    if(!scope||scope.authorityId!==source.authorityId||
       (source.scope&&(["country","qualification","subject"].some(key=>source.scope[key]!==scope[key])||
        !Array.isArray(scope.courses)||scope.courses.some(course=>course?.academy!==source.scope.academy)))||
       (Array.isArray(scope.artifacts)===Array.isArray(scope.courses))||
       (Array.isArray(scope.artifacts)&&scope.artifacts.length>500)||
       (Array.isArray(scope.courses)&&scope.courses.length>100))
      return pending("scope-required");
    let extracted;
    try{extracted=await extractVerifiedSnapshot(snapshot,documentOptions);}
    catch{return pending("extraction-required");}
    let content=extracted.content;
    if(!Array.isArray(content?.topics)){
      if(typeof normalize!=="function")return pending("normalization-required");
      try{content=await normalize(structuredClone(extracted),{sourceId:source.id,authorityId:source.authorityId});}
      catch{return pending("normalization-required");}
    }
    let syllabus;
    try{
      syllabus=createSyllabusDraft({...extracted,content},{
        authorityId:scope.authorityId,country:scope.country,qualification:scope.qualification,
        subject:scope.subject,version:metadata.sha256
      });
    }catch{return pending("normalization-required");}
    if(baseline&&(baseline.sourceId!==source.id||baseline.version!==previous.sha256||
      baseline.publicationAllowed!==false||baseline.authorityId!==scope.authorityId||
      baseline.country!==scope.country||baseline.subject!==scope.subject||baseline.qualification!==scope.qualification))
       return pending("baseline-review-required");
    // Exact content hash versions, stable artifact IDs; initial scope has empty baseline.
    let plan;
    try{
      const previousSyllabus=baseline??{sourceId:source.id,version:"initial",items:[]};
      plan=Array.isArray(scope.courses)
        ?createAcademyCurriculumRegeneration({previous:previousSyllabus,current:syllabus,courses:scope.courses})
        :createCurriculumRegeneration({previous:previousSyllabus,current:syllabus,artifacts:scope.artifacts});
    }catch{return pending("impact-analysis-required");}
    // Stage bytes + normalized syllabus BEFORE queue. Promote checkpoint only
    // AFTER idempotent queue write. A retry after either failure is safe under
    // the existing durable exclusive monitor lease.
    const staged=await store.readRevision(source.id,metadata.sha256);
    if(staged?.draft?.syllabus){
      if(JSON.stringify(staged.draft.syllabus.items)!==JSON.stringify(syllabus.items)||
         JSON.stringify(staged.draft.plan?.jobs)!==JSON.stringify(plan.jobs))return pending("staged-plan-conflict");
    }else{
      await store.stage({snapshot,change,draft:{
        status:"extracted",source:metadata,syllabus,plan,
        reviewStatus:"pending",publicationAllowed:false
      }});
    }
    await queue.enqueue(plan,{verifyExisting:true});
    await store.promote({sourceId:source.id,sha256:metadata.sha256,requireSyllabus:true});
    return {...change,semanticChange:plan.diff.changes.length>0,affectedJobs:plan.jobs.length,
      extractionStatus:"extracted",reviewStatus:"pending",publicationAllowed:false};
  };
}
