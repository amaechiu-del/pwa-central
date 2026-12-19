export function createExamClock({durationSeconds,clock=()=>performance.now(),onExpire=()=>{}}){
 if(!Number.isSafeInteger(durationSeconds)||durationSeconds<1||durationSeconds>86400)throw Error("Invalid duration");
 const start=clock();if(!Number.isFinite(start))throw Error("Invalid clock");
 let last=start,finished=false;
 function tick(){const now=clock();if(!Number.isFinite(now))throw Error("Invalid clock");last=Math.max(last,now);const remainingSeconds=Math.max(0,Math.ceil((durationSeconds*1000-(last-start))/1000));if(!finished&&remainingSeconds===0){finished=true;onExpire();}return {remainingSeconds,expired:remainingSeconds===0,finished,officialResult:false};}
 return {tick,finish(){if(finished)return false;finished=true;return true;}};
}
