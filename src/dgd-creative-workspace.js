import {exportDesignRaster} from "./dgd-raster-export.js";
import {applyBrandKit} from "./dgd-brand-kit.js";
import {mountEditorWorkspace} from "./daes-editor-workspace.js";
import {loadDesignTemplate,listDesignTemplates} from "./daes-design-templates.js";
import {exportDesignSvg} from "./daes-design-export.js";
import {admitGraphicsDraft} from "./daes-ai-design-contract.js";
export function mountGraphicsDesigner(container,{initial=[],onChange=()=>{},confirmReplace=()=>false,projectStore=null,generateDraft=null}={}){
 const doc=container.ownerDocument,root=doc.createElement("section"),bar=doc.createElement("div"),host=doc.createElement("div"),status=doc.createElement("p"),select=doc.createElement("select");
 status.setAttribute("role","status");select.setAttribute("aria-label","Design template");root.append(bar,host,status);container.append(root);
 let editor=mountEditorWorkspace(host,{initial,onChange});
 function replace(layers){if(!confirmReplace())return false;editor.destroy();editor=mountEditorWorkspace(host,{initial:layers,onChange});onChange(editor.snapshot());return true}
 for(const id of listDesignTemplates()){const opt=doc.createElement("option");opt.value=id;opt.textContent=id;select.append(opt)}bar.append(select);
 function button(label,fn){const b=doc.createElement("button");b.type="button";b.className="daes-action";b.textContent=label;b.onclick=()=>{try{fn()}catch{status.textContent="Operation rejected. Check design data."}};bar.append(b)}
 button("Use template",()=>{if(replace(loadDesignTemplate(select.value)))status.textContent="Template loaded"});
 button("Export SVG",()=>{const svg=exportDesignSvg(editor.snapshot()),url=doc.defaultView.URL.createObjectURL(new doc.defaultView.Blob([svg],{type:"image/svg+xml"})),a=doc.createElement("a");a.href=url;a.download="domislink-design.svg";root.append(a);try{a.click();status.textContent="SVG export requested"}finally{a.remove();doc.defaultView.setTimeout(()=>doc.defaultView.URL.revokeObjectURL(url),1000)}});
 const primary=doc.createElement("input"),ink=doc.createElement("input");primary.type=ink.type="color";primary.value="#172554";ink.value="#ffffff";primary.setAttribute("aria-label","Brand primary colour");ink.setAttribute("aria-label","Brand text colour");bar.append(primary,ink);
 button("Apply brand colours",()=>{if(replace(applyBrandKit(editor.snapshot(),{name:"Custom brand",primary:primary.value,text:ink.value})))status.textContent="Brand colours applied"});
 const resolution=doc.createElement("select");resolution.setAttribute("aria-label","Export resolution");for(const n of [512,1000,2048]){const opt=doc.createElement("option");opt.value=String(n);opt.textContent=n+" × "+n;resolution.append(opt)}resolution.value="1000";bar.append(resolution);
 let exporting=false,destroyed=false;
 for(const format of ["png","jpeg"]){const b=doc.createElement("button");b.type="button";b.className="daes-action";b.textContent="Export "+format.toUpperCase();b.onclick=async()=>{if(exporting||destroyed)return;exporting=true;b.disabled=true;try{const blob=await exportDesignRaster(editor.snapshot(),{document:doc,format,size:Number(resolution.value)});if(destroyed)return;const url=doc.defaultView.URL.createObjectURL(blob),a=doc.createElement("a");a.href=url;a.download="domislink-design."+format;root.append(a);try{a.click();status.textContent="Export requested"}finally{a.remove();doc.defaultView.setTimeout(()=>doc.defaultView.URL.revokeObjectURL(url),1000)}}catch{if(!destroyed)status.textContent="Raster export failed"}finally{exporting=false;b.disabled=false}};bar.append(b)}
 if(typeof generateDraft==="function"){
 const prompt=doc.createElement("textarea"),format=doc.createElement("select"),generate=doc.createElement("button");
 prompt.maxLength=4000;prompt.setAttribute("aria-label","AI design prompt");format.setAttribute("aria-label","AI design format");
 for(const value of ["square","portrait","landscape"]){const opt=doc.createElement("option");opt.value=value;opt.textContent=value;format.append(opt)}
 generate.type="button";generate.className="daes-action";generate.textContent="Generate AI design";bar.append(prompt,format,generate);
 let busy=false;
 generate.onclick=async()=>{if(busy||destroyed||!prompt.value.trim())return;busy=true;generate.disabled=true;status.textContent="Generating draft";try{const raw=await generateDraft({prompt:prompt.value.trim(),format:format.value});if(destroyed)return;const draft=admitGraphicsDraft(raw);if(replace(draft.layers))status.textContent="AI draft applied";else status.textContent="AI draft not applied"}catch{if(!destroyed)status.textContent="AI generation unavailable or rejected"}finally{busy=false;generate.disabled=false}};
 }
 if(projectStore){
 const id=doc.createElement("input"),title=doc.createElement("input");id.maxLength=title.maxLength=200;id.setAttribute("aria-label","Project ID");title.setAttribute("aria-label","Project title");bar.append(id,title);let loadedId=null,revision=0;
 button("Save project",()=>{const projectId=id.value.trim();if(!projectId)throw Error("Project ID required");const saved=projectStore.save({projectId,title:title.value.trim(),layers:editor.snapshot(),expectedRevision:loadedId===projectId?revision:0});loadedId=projectId;revision=saved.revision;status.textContent="Saved local revision "+revision});
 button("Open project",()=>{const projectId=id.value.trim(),saved=projectStore.load(projectId);if(!saved){status.textContent="Project not found";return}if(replace(saved.layers)){loadedId=projectId;revision=saved.revision;title.value=saved.title;status.textContent="Recovered local revision "+revision}});
 }
 return {snapshot:()=>editor.snapshot(),applyAiDraft(raw){const draft=admitGraphicsDraft(raw);return replace(draft.layers)},destroy(){destroyed=true;editor.destroy();root.remove()}};
}
