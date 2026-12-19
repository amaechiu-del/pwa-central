// Deliberately restricted XML subset; unsupported constructs fail closed.
export function extractRestrictedXml(bytes,{maxCharacters=1000000}={}){
 const input=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
 if(input.length>maxCharacters||/<!|<\?|&(?!(?:amp|lt|gt|quot|apos);)/i.test(input))throw Error("Unsupported XML construct");
 const stack=[],out=[];let pos=0,roots=0;
 const tokens=/<\/?[A-Za-z_][\w:.-]*\s*\/?>|[^<>]+/g;
 for(const m of input.matchAll(tokens)){
 if(m.index!==pos)throw Error("Unsupported XML syntax");pos+=m[0].length;const t=m[0];
 if(t.startsWith("<")){
 const name=t.match(/^<\/?([A-Za-z_][\w:.-]*)/)[1];
 if(t.startsWith("</")){if(stack.pop()!==name)throw Error("Mismatched XML tag");}
 else {if(!stack.length&&++roots>1)throw Error("Multiple XML roots");if(!t.endsWith("/>"))stack.push(name);if(stack.length>128)throw Error("XML depth limit");}
 }else{if(!stack.length&&t.trim())throw Error("Text outside root");if(stack.length)out.push(t.replace(/&(amp|lt|gt|quot|apos);/g,(_,k)=>({amp:"&",lt:"<",gt:">",quot:'"',apos:"'"}[k])));}
 }
 if(pos!==input.length||stack.length||roots!==1)throw Error("Incomplete XML");
 return out.join(" ").replace(/\s+/g," ").trim();
}
