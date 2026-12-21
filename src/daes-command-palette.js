import {searchCommands} from "./daes-command-search.js";
export function mountCommandPalette(container,{getCommands,onExecute}={}){
 if(!container?.ownerDocument||typeof getCommands!=="function"||typeof onExecute!=="function")throw Error("Host callbacks required");
 const doc=container.ownerDocument,d=doc.createElement("dialog"),input=doc.createElement("input"),results=doc.createElement("div"),close=doc.createElement("button");
 d.className="daes-sheet";d.setAttribute("aria-label","Command palette");input.type="search";input.maxLength=200;input.setAttribute("aria-label","Search commands");close.type="button";close.textContent="Close";close.onclick=()=>d.close();d.append(input,results,close);container.append(d);let previous;
 function render(){results.replaceChildren();for(const c of searchCommands(getCommands(),input.value)){const b=doc.createElement("button");b.type="button";b.className="daes-action";b.textContent=c.label;b.onclick=()=>{if(!searchCommands(getCommands(),"",50).some(x=>x.id===c.id)&&!getCommands().some(x=>x.id===c.id&&x.enabled===true))return;d.close();onExecute(c.id)};results.append(b)}}
 input.addEventListener("input",render);d.addEventListener("close",()=>{if(previous?.isConnected)previous.focus()});
 return {open(){if(d.open)return;previous=doc.activeElement;input.value="";render();d.showModal();input.focus()},destroy(){if(d.open)d.close();d.remove()}};
}
