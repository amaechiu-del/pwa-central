import {partitionKey} from "./offline-contract.js";
// Call only with a scope resolved by the authenticated server boundary.
export function createStudentProgressRepository(db,partition,{clock=Date.now}={}){
 partitionKey(partition);
 const scope=[partition.appId,partition.tenantId,partition.accountId];
 if(!db?.prepare||!db?.batch)throw Error("D1 binding required");
 const where="app_id=? AND tenant_id=? AND account_id=?";
 return {
 async list(){
 const r=await db.prepare("SELECT lesson_id,completed,revision,updated_at FROM deis_student_progress WHERE "+where+" ORDER BY lesson_id LIMIT 1000").bind(...scope).all();
 return r.results.map(x=>({lessonId:x.lesson_id,completed:!!x.completed,revision:x.revision,updatedAt:x.updated_at}));
 },
 async synchronize({operationId,lessonId,completed,expectedRevision}){
 if(typeof operationId!=="string"||!/^[A-Za-z0-9_-]{16,128}$/.test(operationId)||typeof lessonId!=="string"||!lessonId.trim()||lessonId.length>256||typeof completed!=="boolean"||!Number.isSafeInteger(expectedRevision)||expectedRevision<0||expectedRevision>=Number.MAX_SAFE_INTEGER)throw Error("Invalid progress operation");
 const now=clock(), value=Number(completed);
 if(!Number.isSafeInteger(now)||now<0)throw Error("Invalid server time");
 const receipt=db.prepare("INSERT INTO deis_student_operations (app_id,tenant_id,account_id,operation_id,lesson_id,completed,expected_revision,updated_at) SELECT ?,?,?,?,?,?,?,? WHERE COALESCE((SELECT revision FROM deis_student_progress WHERE "+where+" AND lesson_id=?),0)=? ON CONFLICT DO NOTHING").bind(...scope,operationId,lessonId,value,expectedRevision,now,...scope,lessonId,expectedRevision);
 const write=db.prepare("INSERT INTO deis_student_progress (app_id,tenant_id,account_id,lesson_id,completed,revision,updated_at) SELECT ?,?,?,?,?,?,? WHERE changes()=1 ON CONFLICT(app_id,tenant_id,account_id,lesson_id) DO UPDATE SET completed=excluded.completed,revision=excluded.revision,updated_at=excluded.updated_at").bind(...scope,lessonId,value,expectedRevision+1,now);
 const read=db.prepare("SELECT lesson_id,completed,expected_revision FROM deis_student_operations WHERE "+where+" AND operation_id=?").bind(...scope,operationId);
 const results=await db.batch([receipt,write,read]);
 const row=results[2].results[0];
 if(!row||row.lesson_id!==lessonId||row.completed!==value||row.expected_revision!==expectedRevision)return {status:"review-required"};
 return {status:"acknowledged",acknowledgedOperationId:operationId,revision:expectedRevision+1,officialResult:false};
 }
 };
}
