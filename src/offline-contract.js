// Local learning progress only. Not proof of identity, entitlement or exam submission.
export function partitionKey({appId,tenantId,accountId}={}) {
  const values=[appId,tenantId,accountId];
  if(values.some(v=>typeof v!=="string" || !v.trim() || v.length>128)) throw new Error("Invalid partition");
  return JSON.stringify(values);
}
export function createProgressRecord({partition,lessonId,completed,revision,updatedAt}={}) {
  const key=partitionKey(partition);
  if(typeof lessonId!=="string" || !lessonId.trim() || lessonId.length>256 || typeof completed!=="boolean" || !Number.isSafeInteger(revision) || revision<0 || !Number.isSafeInteger(updatedAt) || updatedAt<0) throw new Error("Invalid progress");
  return {schemaVersion:1,key:JSON.stringify([key,lessonId]),partition:key,lessonId,completed,revision,updatedAt,status:"local-only"};
}
export function reconcileProgress(local,remote) {
  if(local?.schemaVersion!==1 || remote?.schemaVersion!==1 || typeof local.key!=="string" || local.key!==remote.key || local.partition!==remote.partition) throw new Error("Partition or record mismatch");
  if(!Number.isSafeInteger(local.revision)||!Number.isSafeInteger(remote.revision)||local.revision<0||remote.revision<0) throw new Error("Invalid revision");
  if(local.revision===remote.revision && local.completed===remote.completed) return {status:"equal",record:remote};
  return {status:"review-required",local,remote};
}
