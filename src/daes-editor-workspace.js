import {createDesignState} from "./daes-design-state.js";
import {mountDesignCanvas} from "./daes-design-canvas.js";
import {mountDesignInspector} from "./daes-design-inspector.js";
export function mountEditorWorkspace(container,{initial=[],onChange=()=>{}}={}){
 const state=createDesignState(initial),doc=container.ownerDocument,root=doc.createElement("section"),toolbar=doc.createElement("div"),canvasHost=doc.createElement("div"),inspectorHost=doc.createElement("aside");
 root.className="daes-editor";toolbar.className="daes-editor-toolbar";canvasHost.className="daes-editor-canvas";inspectorHost.className="daes-editor-inspector";root.append(toolbar,canvasHost,inspectorHost);container.append(root);
 let inspector;const canvas=mountDesignCanvas(canvasHost,{state,onSelect:()=>inspector.refresh(),onChange:()=>{inspector.refresh();onChange(state.snapshot())}});
 function changed(){canvas.render();onChange(state.snapshot())}
 inspector=mountDesignInspector(inspectorHost,{state,onChange:changed});
 let sequence=0;
 for(const kind of ["text","rectangle","ellipse"]){const b=doc.createElement("button");b.type="button";b.className="daes-action";b.textContent="Add "+kind;b.onclick=()=>{if(state.snapshot().length>=100)return;let id;do{id="layer-"+(++sequence)}while(state.snapshot().some(o=>o.id===id));state.add({id,kind,label:kind==="text"?"New text":kind==="ellipse"?"Ellipse":"Rectangle",x:50,y:50,width:200,height:100,fill:kind==="text"?"#182237":"#dce8ff"});state.select(id);inspector.refresh();changed()};toolbar.append(b)}
 return {snapshot:()=>state.snapshot(),destroy(){inspector.destroy();canvas.destroy();root.remove()}};
}
