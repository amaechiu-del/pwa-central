import {positionLayer} from "./daes-design-position.js";
export function mountDesignCanvas(container,{state,onSelect=()=>{},onChange=()=>{},grid=10}){
 const doc=container.ownerDocument,ns="http://www.w3.org/2000/svg",svg=doc.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 1000 1000");svg.setAttribute("aria-label","Design canvas");svg.style.width="100%";container.append(svg);
 function render(){svg.replaceChildren();for(const o of state.snapshot()){const g=doc.createElementNS(ns,"g"),r=doc.createElementNS(ns,"rect"),t=doc.createElementNS(ns,"text");g.setAttribute("tabindex","0");g.setAttribute("role","button");g.setAttribute("aria-label",o.label||o.id);g.setAttribute("aria-pressed",String(state.selected()===o.id));for(const k of ["x","y","width","height"])r.setAttribute(k,String(o[k]));r.setAttribute("fill",o.kind==="text"?"transparent":"#dce8ff");r.setAttribute("stroke",state.selected()===o.id?"#2457a7":"#8795aa");r.setAttribute("stroke-width","3");t.setAttribute("x",String(o.x+5));t.setAttribute("y",String(o.y+20));t.setAttribute("fill","currentColor");t.textContent=o.label;g.append(r,t);const select=()=>{state.select(o.id);for(const n of svg.children){const active=n===g;n.setAttribute("aria-pressed",String(active));n.firstChild.setAttribute("stroke",active?"#2457a7":"#8795aa")}onSelect(o.id)};let drag=null;
 g.style.touchAction="none";
 function point(e){const m=svg.getScreenCTM();if(!m)return null;return new doc.defaultView.DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse())}
 g.onpointerdown=e=>{if(e.button!==0||drag)return;const p=point(e);if(!p)return;select();drag={id:e.pointerId,p,startX:o.x,startY:o.y,next:null};g.setPointerCapture(e.pointerId)};
 g.onpointermove=e=>{if(drag?.id!==e.pointerId)return;const p=point(e);if(!p)return;drag.next=positionLayer(o,drag.startX+p.x-drag.p.x,drag.startY+p.y-drag.p.y,grid);g.setAttribute("transform","translate("+(drag.next.x-o.x)+" "+(drag.next.y-o.y)+")")};
 g.onpointerup=e=>{if(drag?.id!==e.pointerId)return;const next=drag.next;drag=null;g.removeAttribute("transform");if(next&&(next.x!==o.x||next.y!==o.y)){state.update(o.id,next);render();onChange()}};
 g.onlostpointercapture=()=>{drag=null;g.removeAttribute("transform")};
 g.onclick=select;g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select()}};svg.append(g)}}
 render();return {render,destroy:()=>svg.remove()};
}
