import {exportDesignSvg} from "./daes-design-export.js";
export async function exportDesignRaster(layers,{document:doc,format="png",size=1000}={}){
 if(!doc?.defaultView||!["png","jpeg"].includes(format)||!Number.isInteger(size)||size<128||size>2048)throw Error("Invalid raster options");
 const win=doc.defaultView,svg=exportDesignSvg(layers),url=win.URL.createObjectURL(new win.Blob([svg],{type:"image/svg+xml"}));
 try{const img=new win.Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error("Image decode failed"));img.src=url});const canvas=doc.createElement("canvas");canvas.width=canvas.height=size;const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable");if(format==="jpeg"){ctx.fillStyle="#ffffff";ctx.fillRect(0,0,size,size)}ctx.drawImage(img,0,0,size,size);const mime="image/"+format;return await new Promise((resolve,reject)=>canvas.toBlob(b=>b&&b.type===mime?resolve(b):reject(Error("Export unavailable")),mime,0.92))}finally{win.URL.revokeObjectURL(url)}
}
