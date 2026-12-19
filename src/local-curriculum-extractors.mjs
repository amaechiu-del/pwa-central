// Operator-only local tooling. Supply trusted executable locations and run inside
// an independently network-isolated sandbox for untrusted source documents.
import {fileURLToPath} from "node:url";
import {runBoundedProcess} from "./local-bounded-process.mjs";
const script=fileURLToPath(new URL("../scripts/extract-curriculum-document.py",import.meta.url));

export function createLocalCurriculumExtractors({python="python3",pdfToText=null}={}) {
  async function extract(kind,bytes,{maxCharacters=1000000,signal}={}) {
    if(!Number.isSafeInteger(maxCharacters)||maxCharacters<1||maxCharacters>2000000)
      throw Error("Invalid character limit");
    const text=await runBoundedProcess(python,[script,kind,String(maxCharacters)],bytes,{
      maxOutputBytes:Math.min(8_000_000,maxCharacters*4),signal
    });
    if(!text.trim()||text.length>maxCharacters)throw Error("Invalid extracted text");
    return text;
  }
  const extractors=new Map(["docx","xlsx"].map(kind=>[kind,(bytes,options)=>extract(kind,bytes,options)]));
  if(pdfToText)extractors.set("pdf",async(bytes,{maxCharacters=1000000,signal}={})=>{
    if(!Number.isSafeInteger(maxCharacters)||maxCharacters<1||maxCharacters>2000000)
      throw Error("Invalid character limit");
    const text=await runBoundedProcess(pdfToText,["-enc","UTF-8","-","-"],bytes,{
      maxOutputBytes:Math.min(8_000_000,maxCharacters*4),signal
    });
    if(!text.trim()||text.length>maxCharacters)throw Error("Empty or oversized PDF text; OCR may be required");
    return text;
  });
  return {extractors,extractHtml:(bytes,options)=>extract("html",bytes,options)};
}
