import {mountEditorWorkspace} from "./daes-editor-workspace.js";
import {loadDesignTemplate,listDesignTemplates} from "./daes-design-templates.js";
import {exportDesignSvg} from "./daes-design-export.js";
import {admitGraphicsDraft} from "./daes-ai-design-contract.js";
export function mountGraphicsDesigner(container,{initial=[],onChange=()=>{},confirmReplace=()=>false}={}){
 const doc=container.ownerDocument,root=doc.createElement("section"),bar=doc.createElement("div"),host=doc.createElement("div"),status=doc.createElement("p"),select=doc.createElement("select");
 status.setAttribute("role","status");select.setAttribute("aria-label","Design template");root.append(bar,host,status);container.append(root);
 let editor=mountEditorWorkspace(host,{initial,onChange});
 function replace(layers){if(!confirmReplace())return false;editor.destroy();editor=mountEditorWorkspace(host,{initial:layers,onChange});onChange(editor.snapshot());return true}
 for(const id of listDesignTemplates()){const opt=doc.createElement("option");opt.value=id;opt.textContent=id;select.append(opt)}bar.append(select);
 function button(label,fn){const b=doc.createElement("button");b.type="button";b.className="daes-action";b.textContent=label;b.onclick=()=>{try{fn()}catch{status.textContent="Operation rejected. Check design data."}};bar.append(b)}
 button("Use template",()=>{if(replace(loadDesignTemplate(select.value)))status.textContent="Template loaded"});
 button("Export SVG",()=>{const svg=exportDesignSvg(editor.snapshot()),url=doc.defaultView.URL.createObjectURL(new doc.defaultView.Blob([svg],{type:"image/svg+xml"})),a=doc.createElement("a");a.href=url;a.download="domislink-design.svg";root.append(a);try{a.click();status.textContent="SVG export requested"}finally{a.remove();doc.defaultView.setTimeout(()=>doc.defaultView.URL.revokeObjectURL(url),1000)}});
 return {snapshot:()=>editor.snapshot(),applyAiDraft(raw){const draft=admitGraphicsDraft(raw);return replace(draft.layers)},destroy(){editor.destroy();root.remove()}};
}
