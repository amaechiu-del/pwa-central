// Node-only trusted operator transport; no shell, URL, credentials or browser session.
// Not a substitute for an OS sandbox when running native parsers on untrusted files.
import {spawn} from "node:child_process";

export function runBoundedProcess(command,args,input,{maxOutputBytes=1024*1024,timeoutMs=15000,signal}={}) {
  if(typeof command!=="string"||!command||!Array.isArray(args)||
     args.some(arg=>typeof arg!=="string")||!(input instanceof Uint8Array)||
     !Number.isSafeInteger(maxOutputBytes)||maxOutputBytes<1||maxOutputBytes>8_000_000||
     !Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>90000) throw Error("Invalid process request");
  return new Promise((resolve,reject)=>{
    const child=spawn(command,args,{shell:false,stdio:["pipe","pipe","ignore"],env:{PATH:process.env.PATH??""}});
    const chunks=[];let size=0,failed=null;
    const stop=error=>{failed??=error;child.kill("SIGKILL");};
    const timer=setTimeout(()=>stop(new DOMException("Process timeout","TimeoutError")),timeoutMs);
    const abort=()=>stop(signal.reason??new Error("Aborted"));
    if(signal?.aborted)abort();else signal?.addEventListener("abort",abort,{once:true});
    child.on("error",error=>{failed??=error;});
    child.stdout.on("data",chunk=>{
      size+=chunk.length;
      if(size>maxOutputBytes){stop(new Error("Process output exceeds limit"));return;}
      chunks.push(chunk);
    });
    child.stdin.on("error",()=>{});
    child.on("close",code=>{
      clearTimeout(timer);signal?.removeEventListener("abort",abort);
      if(failed||code!==0){reject(failed??new Error("Local process rejected input"));return;}
      try{resolve(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks)));}catch(error){reject(error);}
    });
    child.stdin.end(input);
  });
}
