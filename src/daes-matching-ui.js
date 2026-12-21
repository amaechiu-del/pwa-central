import {createMatchingActivity} from "./daes-matching.js";
export function mountMatchingActivity(container,{pairs,rightOrder}){
 const state=createMatchingActivity(pairs),doc=container.ownerDocument,root=doc.createElement("section"),status=doc.createElement("p"),controls=doc.createElement("div");
 const right=rightOrder??pairs.map(p=>p.right).sort((a,b)=>a.localeCompare(b));if(right.length!==pairs.length||new Set(right).size!==right.length||right.some(r=>!pairs.some(p=>p.right===r)))throw Error("Invalid choices");
 const selects=[];status.setAttribute("role","status");root.append(controls,status);container.append(root);
 function update(){const r=state.result();status.textContent=r.correct+" of "+r.total+" correct; "+r.answered+" answered. Practice only."}
 function sync(){state.reset();for(const [p,s] of selects)if(s.value!=="")state.match(p.left,right[Number(s.value)]);update()}
 for(const p of pairs){const label=doc.createElement("label"),s=doc.createElement("select"),empty=doc.createElement("option");label.textContent=p.left+" ";empty.value="";empty.textContent="Choose answer";s.append(empty);right.forEach((r,i)=>{const o=doc.createElement("option");o.value=String(i);o.textContent=r;s.append(o)});s.onchange=()=>{if(s.value!=="")for(const [,other] of selects)if(other!==s&&other.value===s.value)other.value="";sync()};label.append(s);controls.append(label);selects.push([p,s])}
 const reset=doc.createElement("button");reset.type="button";reset.className="daes-action";reset.textContent="Reset";reset.onclick=()=>{for(const [,s] of selects)s.value="";sync()};root.append(reset);update();return {result:()=>state.result(),destroy:()=>root.remove()};
}
