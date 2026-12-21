import {createSplitPane} from "./daes-split-pane.js";
export function mountSplitWorkspace(container,options={}){
 const state=createSplitPane(options),doc=container.ownerDocument,root=doc.createElement("div"),left=doc.createElement("section"),right=doc.createElement("section"),handle=doc.createElement("div");
 root.style.display="grid";handle.tabIndex=0;handle.setAttribute("role","separator");handle.setAttribute("aria-label","Resize workspace");handle.setAttribute("aria-orientation","vertical");handle.setAttribute("aria-valuemin",String(options.min??20));handle.setAttribute("aria-valuemax",String(options.max??80));handle.style.cssText="cursor:col-resize;touch-action:none;background:var(--daes-selected,#dce8ff)";left.style.minWidth=right.style.minWidth="0";
 function render(){const v=state.get();root.style.gridTemplateColumns="minmax(0,"+v+"fr) 48px minmax(0,"+(100-v)+"fr)";handle.setAttribute("aria-valuenow",String(v))}
 handle.onkeydown=e=>{if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key)){e.preventDefault();state.key(e.key);render()}};
 let pointer=null;handle.onpointerdown=e=>{if(pointer!==null)return;pointer=e.pointerId;handle.setPointerCapture(pointer)};handle.onpointermove=e=>{if(pointer!==e.pointerId)return;const r=root.getBoundingClientRect();if(r.width>48){state.fromPointer(e.clientX-r.left-24,r.width-48);render()}};handle.onlostpointercapture=()=>{pointer=null};
 root.append(left,handle,right);container.append(root);render();return {left,right,destroy:()=>root.remove()};
}
