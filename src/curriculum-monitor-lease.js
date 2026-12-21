// Private host adapter; existing authorized D1 only. No TTL takeover because
// snapshot promotion writes to an independent object store.
const KEY="deis-curriculum-monitor";
const stamp=s=>typeof s==="string"&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
export function createCurriculumMonitorLease(db,{cryptoProvider=globalThis.crypto,clock=Date.now}={}){
 if(!db?.prepare||typeof cryptoProvider?.randomUUID!=="function"||typeof clock!=="function")throw Error("Existing monitor binding required");
 const time=()=>{const n=clock();if(!Number.isSafeInteger(n)||n<0)throw Error("Invalid monitor clock");return n;};
 const status=()=>db.prepare("SELECT monitor_id,last_completed_at,last_instruction_completed_at,lock_token,locked_at,last_recovered_at FROM deis_monitor_checkpoints WHERE monitor_id=?").bind(KEY).first();
 return {
  async runExclusive(key,run){
   if(key!==KEY||typeof run!=="function")throw Error("Invalid monitor scope");
   const token=cryptoProvider.randomUUID();
   if(typeof token!=="string"||!token)throw Error("Invalid monitor token");
   const row=await db.prepare("INSERT INTO deis_monitor_checkpoints (monitor_id,lock_token,locked_at) VALUES (?,?,?) ON CONFLICT(monitor_id) DO UPDATE SET lock_token=excluded.lock_token,locked_at=excluded.locked_at WHERE deis_monitor_checkpoints.lock_token IS NULL RETURNING last_completed_at,last_instruction_completed_at").bind(KEY,token,time()).first();
   if(!row)return {status:"busy-or-recovery-required",publicationAllowed:false};
   let active=true;
   const complete=async(column,value)=>{
    if(!active||!stamp(value))throw Error("Invalid monitor checkpoint");
    // column is an internal constant, not caller input.
    const result=await db.prepare("UPDATE deis_monitor_checkpoints SET "+column+"=? WHERE monitor_id=? AND lock_token=? AND ("+column+" IS NULL OR "+column+"<=?)").bind(value,KEY,token,value).run();
    if(result.meta.changes!==1)throw Error("Monitor ownership lost or checkpoint regressed");
   };
   try{
    return await run({lastCompletedAt:row.last_completed_at,lastInstructionCompletedAt:row.last_instruction_completed_at,
       complete:value=>complete("last_completed_at",value),
       completeInstructions:value=>complete("last_instruction_completed_at",value)});
   }finally{
    active=false;
    const result=await db.prepare("UPDATE deis_monitor_checkpoints SET lock_token=NULL,locked_at=NULL WHERE monitor_id=? AND lock_token=?").bind(KEY,token).run();
    if(result.meta.changes!==1)throw Error("Monitor ownership lost");
   }
  },
  // Trusted operator-only recovery. The host must establish the previous
  // invocation has stopped; age alone never proves that it cannot write to R2.
  async inspect(){return status();},
  async recoverStoppedRun({expectedToken,authorizeStoppedRun}={}){
   if(typeof expectedToken!=="string"||!expectedToken||typeof authorizeStoppedRun!=="function")throw Error("Explicit stopped-run authorization required");
   const row=await status();
   if(!row||row.lock_token!==expectedToken)return {status:"not-owner",publicationAllowed:false};
   if(await authorizeStoppedRun(structuredClone(row))!==true)return {status:"authorization-required",publicationAllowed:false};
   const result=await db.prepare("UPDATE deis_monitor_checkpoints SET lock_token=NULL,locked_at=NULL,last_recovered_at=? WHERE monitor_id=? AND lock_token=? AND locked_at=?").bind(time(),KEY,expectedToken,row.locked_at).run();
   return {status:result.meta.changes===1?"recovered":"not-owner",publicationAllowed:false};
  }
 };
}
