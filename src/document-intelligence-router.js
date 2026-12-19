import {parseCurriculumCsv} from "./curriculum-csv-parser.js";
import {extractRestrictedXml} from "./curriculum-xml-parser.js";
import {extractCurriculumHtml} from "./curriculum-html-extractor.js";
import {extractOfficeDocument} from "./curriculum-office-extraction.js";
export async function routeDocument(bytes,{mediaType,parseDocument,extractors,cryptoProvider=globalThis.crypto}={}){
 if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>5242880)throw Error("Invalid document size");
 const type=String(mediaType).split(";")[0].trim().toLowerCase();
 let content;
 switch(type){
 case "application/json":content=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));break;
 case "text/plain":content=new TextDecoder("utf-8",{fatal:true}).decode(bytes);break;
 case "text/csv":content=parseCurriculumCsv(bytes);break;
 case "application/xml":case "text/xml":content=extractRestrictedXml(bytes);break;
 case "text/html":content=extractCurriculumHtml(bytes,{parseDocument});break;
 case "application/pdf":case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":content=(await extractOfficeDocument(bytes,{mediaType:type,extractors})).text;break;
 default:throw Error("Unsupported media type");
 }
 const digest=await cryptoProvider.subtle.digest("SHA-256",bytes);
 return {schemaVersion:1,mediaType:type,sha256:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,"0")).join(""),content,reviewStatus:"pending",authorityVerified:false,publicationAllowed:false};
}
