import {positionLayer} from "./daes-design-position.js";
export function mountDesignInspector(container,{state,onChange=()=>{},grid=10}){
 const doc=container.ownerDocument,root=doc.createElement("section");container.append(root);
 const layers=doc.createElement("select"),fields=doc.createElement("div"),status=doc.createElement("p");layers.setAttribute("aria-label","Select layer");status.setAttribute("role","status");root.append(layers,fields,status);
 function button(label,fn){const b=doc.createElement("button");b.type="button";b.className="daes-action";b.textContent=label;b.onclick=()=>{try{fn();status.textContent="";refresh();onChange()}catch{status.textContent="Edit rejected: check object bounds."}};return b}
 function refresh(){layers.replaceChildren();const empty=doc.createElement("option");empty.value="";empty.textContent="Select layer";layers.append(empty);for(const o of state.snapshot()){const opt=doc.createElement("option");opt.value=o.id;opt.textContent=o.label||o.id;layers.append(opt)}layers.value=state.selected()??"";fields.replaceChildren();const o=state.snapshot().find(x=>x.id===state.selected());if(!o)return;
 for(const k of ["label","x","y","width","height","fill","fontSize"]){const label=doc.createElement("label"),input=doc.createElement("input");label.textContent=k+" ";input.type=k==="label"?"text":k==="fill"?"color":"number";input.value=String(o[k]);if(k==="label")input.maxLength=500;else input.step="any";input.onchange=()=>{try{if(k!=="label"&&k!=="fill"&&input.value.trim()==="")throw Error("Empty");state.update(o.id,{[k]:k==="label"||k==="fill"?input.value:Number(input.value)});status.textContent="";onChange()}catch{input.value=String(state.snapshot().find(x=>x.id===o.id)?.[k]??"");status.textContent="Invalid property"}};label.append(input);fields.append(label)}
 for(const [label,dx,dy] of [["Left",-1,0],["Right",1,0],["Up",0,-1],["Down",0,1]])fields.append(button(label,()=>{const current=state.snapshot().find(x=>x.id===state.selected());state.update(current.id,positionLayer(current,current.x+dx*grid,current.y+dy*grid,grid))}));
 fields.append(button("Delete layer",()=>state.remove(o.id)));
 }
 layers.onchange=()=>{state.select(layers.value||null);refresh();onChange()};root.append(button("Undo",()=>state.undo()),button("Redo",()=>state.redo()));refresh();return {refresh,destroy:()=>root.remove()};
}
