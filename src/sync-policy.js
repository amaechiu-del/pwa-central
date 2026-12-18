import {createProgressRecord} from "./offline-contract.js";
// Pure queue policy. Transport, durable queue and authenticated server are separate.
export function enqueueProgress({partition,progress,operationId,now}={}) {
  if(typeof operationId!=="string" || !/^[a-zA-Z0-9_-]{16,128}$/.test(operationId) || !Number.isSafeInteger(now)||now<0) throw new Error("Invalid operation");
  return {operationId,kind:"learning-progress",record:createProgressRecord({...progress,partition}),attempts:0,nextAttemptAt:now,status:"pending"};
}
export function applySyncResult(entry,{httpStatus,acknowledgedOperationId,now}={}) {
  if(entry?.kind!=="learning-progress" || entry.status!=="pending" || !Number.isSafeInteger(entry.attempts)||entry.attempts<0||entry.attempts>=6||!Number.isSafeInteger(now)||now<0) throw new Error("Invalid queue transition");
  const attempts=entry.attempts+1;
  const update=(status,extra={})=>({...entry,attempts,status,...extra});
  if(Number.isInteger(httpStatus)&&httpStatus>=200&&httpStatus<300&&acknowledgedOperationId===entry.operationId) return update("acknowledged");
  if(httpStatus===401||httpStatus===403) return update("authorization-required");
  if(httpStatus===409||httpStatus===412) return update("review-required");
  if(httpStatus===null||httpStatus===429||httpStatus===408||(Number.isInteger(httpStatus)&&httpStatus>=500&&httpStatus<=599)){
    if(attempts>=6) return update("retry-exhausted");
    return update("pending",{nextAttemptAt:now+Math.min(300000,1000*2**(attempts-1))});
  }
  return update("review-required");
}
