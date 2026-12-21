// Declarative visual editor state; no executable content or remote resources.
export function createDesignState(initial=[]){
 const validate=items=>{if(!Array.isArray(items)||items.length>100)throw Error("Invalid layers");const ids=new Set();return items.map(o=>{if(!o||typeof o.id!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(o.id)||ids.has(o.id)||!["text","rectangle"].includes(o.kind)||typeof o.label!=="string"||o.label.length>500||![o.x,o.y,o.width,o.height].every(Number.isFinite)||o.x<0||o.y<0||o.width<1||o.height<1||o.x+o.width>1000||o.y+o.height>1000)throw Error("Invalid layer");ids.add(o.id);return {id:o.id,kind:o.kind,label:o.label,x:o.x,y:o.y,width:o.width,height:o.height}})};
 let layers=validate(initial),past=[],future=[],selected=null;
 const snapshot=()=>structuredClone(layers);
 function replace(next){const checked=validate(next);past.push(snapshot());if(past.length>50)past.shift();layers=checked;future=[];if(!layers.some(o=>o.id===selected))selected=null}
 function restore(from,to){if(!from.length)return false;to.push(snapshot());layers=from.pop();if(!layers.some(o=>o.id===selected))selected=null;return true}
 return {snapshot,select(id){if(id!==null&&!layers.some(o=>o.id===id))throw Error("Unknown layer");selected=id},selected:()=>selected,add(o){replace([...layers,o])},update(id,patch){if(!layers.some(o=>o.id===id)||!patch||Object.keys(patch).some(k=>!["label","x","y","width","height"].includes(k)))throw Error("Invalid edit");replace(layers.map(o=>o.id===id?{...o,...patch}:o))},remove(id){if(!layers.some(o=>o.id===id))throw Error("Unknown layer");replace(layers.filter(o=>o.id!==id))},undo:()=>restore(past,future),redo:()=>restore(future,past)};
}
