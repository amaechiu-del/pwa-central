import {compileBuilderRegistry} from "./builder-registry.js";
import {planBuilderProgression} from "./builder-progression.js";
import {dispatchBuilder} from "./builder-dispatch.js";
import {createBuilderLease} from "./builder-lease.js";
import {createBuilderResults} from "./builder-results.js";
import {createBuilderRetryStore} from "./builder-retry-store.js";

const validId = value => typeof value === "string" && value.length > 0 && value.length <= 2048;

// Internal, source/version-scoped snapshot. Artifact dependencies must resolve to
// jobs in that exact scope; no references to unrelated curriculum versions.
export async function loadBuilderSnapshot(db, {sourceId, targetVersion, builderIds, now}) {
  if (!db?.prepare || !validId(sourceId) || !validId(targetVersion) ||
      !Array.isArray(builderIds) || builderIds.length > 100 ||
      builderIds.some(id => !validId(id)) || !Number.isSafeInteger(now)) throw Error("Invalid snapshot scope");
  const {results: rows} = await db.prepare(
    "SELECT j.job_id,j.source_id,j.target_version,j.status,j.payload,r.attempts,r.next_attempt_at FROM deis_regeneration_jobs j LEFT JOIN deis_builder_retries r ON r.job_id=j.job_id WHERE j.source_id=? AND j.target_version=? ORDER BY j.created_at,j.job_id LIMIT 501"
  ).bind(sourceId, targetVersion).all();
  if (rows.length > 500) throw Error("Snapshot exceeds scope limit");
  const byArtifact = new Map();
  for (const row of rows) {
    const job = JSON.parse(row.payload);
    if (row.source_id !== sourceId || row.target_version !== targetVersion ||
        job.sourceId !== sourceId || job.targetVersion !== targetVersion ||
        !validId(job.artifactId) || !validId(job.kind) || byArtifact.has(job.artifactId) ||
        row.job_id !== JSON.stringify([sourceId, targetVersion, job.artifactId]) ||
        job.jobId !== row.job_id || job.executionAuthorized !== false ||
        job.publicationAllowed !== false || job.reviewRequired !== true ||
        typeof job.requiresRemovalReview !== "boolean" ||
        !Array.isArray(job.dependsOn) || job.dependsOn.length > 500 ||
        job.dependsOn.some(id => !validId(id)) ||
        !["queued", "leased", "completed", "failed", "review-required"].includes(row.status) ||
        (row.attempts !== null && (!Number.isInteger(row.attempts) || row.attempts < 1 || row.attempts > 6)) ||
        (row.next_attempt_at !== null && !Number.isSafeInteger(row.next_attempt_at))) {
      throw Error("Invalid persisted builder job");
    }
    byArtifact.set(job.artifactId, {
      ...job, status: row.status, attempts: row.attempts ?? 0,
      nextAttemptAt: row.next_attempt_at, executionAuthorized: false
    });
  }
  const visiting = new Set(), visited = new Set();
  function visit(artifactId) {
    if (visiting.has(artifactId)) throw Error("Persisted dependency cycle");
    if (visited.has(artifactId)) return;
    const job = byArtifact.get(artifactId);
    if (!job) throw Error("Missing scoped dependency");
    visiting.add(artifactId);
    job.dependsOn.forEach(visit);
    visiting.delete(artifactId);
    visited.add(artifactId);
  }
  for (const id of byArtifact.keys()) visit(id);
  const jobs = [...byArtifact.values()].map(job => ({
    ...job, dependsOn: job.dependsOn.map(id => byArtifact.get(id).jobId)
  }));
  // Count all live leases owned by these builders, not just this source/version.
  const {results: activeRows} = await db.prepare(
    "SELECT job_id,owner_id FROM deis_builder_leases WHERE expires_at>? AND owner_id IN (SELECT value FROM json_each(?)) LIMIT 501"
  ).bind(now, JSON.stringify(builderIds)).all();
  if (activeRows.length > 500) throw Error("Active lease limit exceeded");
  return {jobs, active: activeRows.map(r => ({jobId:r.job_id,builderId:r.owner_id}))};
}

// Internal server-side tick; no HTTP route, scheduler, provider credentials, or
// publication path. Registrations and authorization must be supplied by trusted code.
export async function runBuilderTick({db, config, registrations, sourceId, targetVersion,
                                      authorize, concurrency=3, clock=Date.now}) {
  const builders = compileBuilderRegistry(config, registrations);
  if (!config.executionEnabled) return {status:"disabled", results:[], publicationAllowed:false};
  if (!builders.length) return {status:"no-verified-executor", results:[], publicationAllowed:false};
  if (typeof authorize !== "function") throw Error("Server authorization required");
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 5) throw Error("Invalid concurrency");
  const {jobs,active} = await loadBuilderSnapshot(db,{
    sourceId,targetVersion,builderIds:builders.map(b=>b.id),now:clock()
  });
  // Never interpret the persisted payload as execution authorization.
  for (const job of jobs) {
    if (job.status === "queued" && job.attempts < 6 &&
        !(job.attempts > 0 && job.nextAttemptAt === null) &&
        job.requiresRemovalReview !== true) {
      // The callback checks source/version authorization; dispatch rechecks it for the chosen builder.
      job.executionAuthorized = await authorize(structuredClone(job),null) === true;
    }
  }
  const plan = planBuilderProgression({jobs,builders,active,now:clock()});
  const byJob = new Map(jobs.map(job=>[job.jobId,job]));
  const byBuilder = new Map(builders.map(builder=>[builder.id,builder]));
  const dependencies = new Map(jobs.map(job=>[job.jobId,job.status]));
  const leases = createBuilderLease(db,{clock});
  const results = createBuilderResults(db,{clock});
  const retries = createBuilderRetryStore(db,{clock});
  const assignments = plan.assignments.filter(a=>a.status==="planned").slice(0,concurrency);
  const dispatched = await Promise.all(assignments.map(async a => {
    const job = byJob.get(a.jobId), builder = byBuilder.get(a.builderId);
    try {
      const result = await dispatchBuilder({
        job,dependencies,ownerId:builder.id,executors:builder.executors,
        // Capacity, retry state and dependency completion are checked in the
        // same SQL statement as claiming the existing lease.
        leases:{...leases,acquire: ({jobId,ownerId,ttlSeconds})=>leases.acquire({
          jobId,ownerId,ttlSeconds,capacity:builder.capacity,
          dependencyJobIds:job.dependsOn,expectedAttempts:job.attempts
        })},
        results,retries,clock,authorize:(candidate,id)=>authorize(structuredClone(candidate),id)
      });
      return {jobId:job.jobId,builderId:builder.id,...result,publicationAllowed:false};
    } catch {
      return {jobId:job.jobId,builderId:builder.id,status:"dispatch-error",publicationAllowed:false};
    }
  }));
  return {status:"tick-complete",plan,results:dispatched,publicationAllowed:false};
}
