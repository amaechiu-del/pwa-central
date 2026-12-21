import {moveWidget} from "./daes-dashboard-order.js";
export function mountWidgetPanel(container,{widgets,onChange=()=>{}}){
 const doc=container.ownerDocument,byId=new Map(widgets.map(w=>[w.id,w]));
 let order=widgets.map(w=>w.id);if(!order.length||new Set(order).size!==order.length||widgets.some(w=>typeof w.render!=="function"))throw Error("Invalid widgets");
 const root=doc.createElement("section");root.className="daes-widget-panel";container.append(root);
 const nodes=new Map();
 for(const w of widgets){const article=doc.createElement("article"),title=doc.createElement("h3"),body=doc.createElement("div");title.textContent=w.label;article.append(title);for(const [label,delta] of [["Move earlier",-1],["Move later",1]]){const b=doc.createElement("button");b.type="button";b.className="daes-action";b.textContent=label;b.setAttribute("aria-label",label+": "+w.label);b.onclick=()=>{const i=order.indexOf(w.id),n=i+delta;if(n<0||n>=order.length)return;order=moveWidget(order,w.id,n);for(const id of order)root.append(nodes.get(id));b.focus();onChange([...order])};article.append(b)}article.append(body);w.render(body);nodes.set(w.id,article);root.append(article)}
 return {getOrder:()=>[...order],destroy:()=>root.remove()};
}
