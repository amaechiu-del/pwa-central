// Shared adaptive layout policy; no device fingerprinting or network calls.
export function adaptiveWorkspace({width, destinations, activeId, reducedMotion=false}={}){
 if(!Number.isFinite(width)||width<0||!Array.isArray(destinations)||!destinations.length||destinations.length>50)throw Error("Invalid workspace");
 const ids=new Set();
 for(const d of destinations){if(typeof d?.id!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(d.id)||ids.has(d.id)||typeof d.label!=="string"||!d.label.trim()||d.label.length>100)throw Error("Invalid destination");ids.add(d.id)}
 if(!ids.has(activeId))throw Error("Unknown active destination");
 const compact=width<600,expanded=width>=1200;
 const visible=compact?destinations.slice(0,4):destinations;
 return {layout:compact?"compact":expanded?"expanded":"medium",navigation:compact?"bottom":expanded?"drawer":"rail",primary:visible.map(d=>({id:d.id,label:d.label,active:d.id===activeId})),overflow:compact?destinations.slice(4).map(d=>({id:d.id,label:d.label,active:d.id===activeId})):[],activeId,splitPane:expanded,minTouchTarget:48,motionMs:reducedMotion?0:180};
}
