// Explicit local operator-only adapter for the already existing Studio runner.
import {readFile} from "node:fs/promises";
import {dirname,join,resolve} from "node:path";
import {createHash} from "node:crypto";
import {runBoundedProcess} from "./local-bounded-process.mjs";

export const STUDIO_DEIS_SOURCE=Object.freeze({
  repository:"amaechiu-del/domislink-ai-studio",
  commit:"7b811fea652fce54958dffd9c879376e74b85c87",
  runnerSha256:"5f1bd753e119d5a3ea78511144c8f968d1c065fcaf6fb67f31437683791c22ba",
  contractSha256:"68b43e53344ce8e0d2727627aa0c0fd476e4efebd4a4af7dfbc5e41ef465fe19"
});
const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
export function createLocalStudioDraftTransport({runnerPath}={}){
  if(typeof runnerPath!=="string"||!runnerPath)throw Error("Trusted local Studio runner path required");
  const path=resolve(runnerPath);
  return async(envelope,{signal}={})=>{
    const [runner,contract]=await Promise.all([readFile(path),readFile(join(dirname(path),"contract.mjs"))]);
    if(digest(runner)!==STUDIO_DEIS_SOURCE.runnerSha256||digest(contract)!==STUDIO_DEIS_SOURCE.contractSha256)
      throw Error("Studio runner revision mismatch");
    const bytes=new TextEncoder().encode(JSON.stringify(envelope));
    if(bytes.length>256*1024)throw Error("Studio request exceeds byte limit");
    const output=await runBoundedProcess(process.execPath,[path],bytes,{maxOutputBytes:256*1024,signal});
    return JSON.parse(output);
  };
}
