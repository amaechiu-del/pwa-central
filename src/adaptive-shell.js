import {adaptiveWorkspace} from "./adaptive-workspace.js";
// Mount into an application-owned container. Route authorization remains with host.
export function mountAdaptiveShell(container,{destinations,activeId,onNavigate,title="DomisLink"}={}){
 if(!container?.ownerDocument||typeof onNavigate!=="function")throw Error("Host container and navigation required");
 const doc=container.ownerDocument,win=doc.defaultView;
 const shell=doc.createElement("section");shell.className="daes-shell";
 const header=doc.createElement("header");header.className="daes-header";header.textContent=title;
 const nav=doc.createElement("nav");nav.className="daes-nav";nav.setAttribute("aria-label","Application navigation");
 const main=doc.createElement("main");main.className="daes-content";
 shell.append(header,nav,main);container.append(shell);
 let current=activeId,disposed=false;
 function render(){
  if(disposed)return;
  const policy=adaptiveWorkspace({width:container.clientWidth,destinations,activeId:current,reducedMotion:win.matchMedia("(prefers-reduced-motion: reduce)").matches});
  shell.dataset.layout=policy.layout;
  const focused=doc.activeElement?.dataset?.destination;
  nav.replaceChildren();
  function button(d){const b=doc.createElement("button");b.type="button";b.dataset.destination=d.id;b.textContent=d.label;if(d.active)b.setAttribute("aria-current","page");b.addEventListener("click",()=>onNavigate(d.id));return b}
  for(const d of policy.primary)nav.append(button(d));
  if(policy.overflow.length){const more=doc.createElement("details"),label=doc.createElement("summary");label.textContent="More";more.append(label);for(const d of policy.overflow)more.append(button(d));if(policy.overflow.some(d=>d.active))more.open=true;nav.append(more)}
  if(focused){const b=[...nav.querySelectorAll("button")].find(b=>b.dataset.destination===focused);if(b){if(b.closest("details"))b.closest("details").open=true;b.focus()}}
 }
 const observer=new win.ResizeObserver(render);render();observer.observe(container);
 return {content:main,setActive(id){adaptiveWorkspace({width:container.clientWidth,destinations,activeId:id});current=id;render()},destroy(){disposed=true;observer.disconnect();shell.remove()}};
}
