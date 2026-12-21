import {createDesignState} from "./daes-design-state.js";
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
export function exportDesignSvg(layers){
 const items=createDesignState(layers).snapshot();
 const body=items.map(o=>{if(typeof o.fill!=="string"||!/^#[0-9a-fA-F]{6}$/.test(o.fill))throw Error("Invalid fill");const {x,y,width:w,height:h,fill,fontSize:f}=o;const shape=o.kind==="ellipse"?`<ellipse cx="${x+w/2}" cy="${y+h/2}" rx="${w/2}" ry="${h/2}" fill="${fill}"/>`:o.kind==="rectangle"?`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`:"";return shape+`<text x="${x+5}" y="${y+f}" font-size="${f}" fill="${o.kind==="text"?fill:"#182237"}">${escape(o.label)}</text>`}).join("");
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">'+body+'</svg>';
}
