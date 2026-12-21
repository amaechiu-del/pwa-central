// Bounded split-pane state for mouse, touch and keyboard adapters.
export function createSplitPane({initial=50,min=20,max=80,step=5}={}){
 if(![initial,min,max,step].every(Number.isFinite)||min<0||max>100||min>=max||initial<min||initial>max||step<=0)throw Error("Invalid split pane");
 let value=initial;
 const set=v=>{if(!Number.isFinite(v))throw Error("Invalid pane size");value=Math.min(max,Math.max(min,v));return value};
 return {get:()=>value,set,reset:()=>set(initial),fromPointer:(offset,width)=>{if(!Number.isFinite(width)||width<=0)throw Error("Invalid pane width");return set(offset/width*100)},key:k=>k==="ArrowLeft"?set(value-step):k==="ArrowRight"?set(value+step):k==="Home"?set(min):k==="End"?set(max):value};
}
