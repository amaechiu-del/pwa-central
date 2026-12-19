// Requires a trusted inert HTML parser (e.g. browser DOMParser).
// Never insert parsed nodes into a live document.
export function extractCurriculumHtml(bytes,{parseDocument,maxCharacters=1000000}={}){
 if(typeof parseDocument!=="function")throw Error("Inert HTML parser required");
 const html=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
 if(html.length>maxCharacters)throw Error("HTML size limit");
 const doc=parseDocument(html);
 if(!doc?.body||typeof doc.querySelectorAll!=="function")throw Error("Invalid parsed document");
 for(const node of doc.querySelectorAll("script,style,template,noscript,iframe,object,embed,svg,canvas,head,[hidden]"))node.remove();
 const output=doc.body.textContent.replace(/\s+/g," ").trim();
 if(output.length>maxCharacters)throw Error("Extracted text limit");
 return output;
}
