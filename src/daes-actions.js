// Host supplies authorized actions; labels are plain text.
export function mountFloatingAction(container,{label,onActivate}={}){
 if(!container?.ownerDocument||typeof label!=="string"||!label.trim()||typeof onActivate!=="function")throw Error("Valid action required");
 const b=container.ownerDocument.createElement("button");b.type="button";b.className="daes-action daes-fab";b.textContent=label;
 b.addEventListener("click",onActivate);container.append(b);
 return {setDisabled(v){b.disabled=Boolean(v)},destroy(){b.remove()}};
}
export function mountActionSheet(container,{title,actions}={}){
 if(!container?.ownerDocument||typeof title!=="string"||!title.trim()||!Array.isArray(actions)||!actions.length||actions.length>30||actions.some(a=>typeof a?.label!=="string"||!a.label.trim()||typeof a.run!=="function"))throw Error("Valid sheet actions required");
 const doc=container.ownerDocument,d=doc.createElement("dialog"),heading=doc.createElement("h2"),close=doc.createElement("button");
 d.className="daes-sheet";heading.textContent=title;d.setAttribute("aria-label",title);close.type="button";close.className="daes-action";close.textContent="Close";close.onclick=()=>d.close();d.append(heading);
 let previous=null;
 for(const a of actions){const b=doc.createElement("button");b.type="button";b.className="daes-action";b.textContent=a.label;b.disabled=a.disabled===true;b.onclick=()=>{d.close();a.run()};d.append(b)}
 d.append(close);container.append(d);d.addEventListener("close",()=>{if(previous?.isConnected)previous.focus()});
 return {open(){if(!d.open){previous=doc.activeElement;d.showModal();close.focus()}},close(){if(d.open)d.close()},destroy(){if(d.open)d.close();d.remove()}};
}
