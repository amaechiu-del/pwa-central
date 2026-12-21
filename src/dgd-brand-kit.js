import {createDesignState} from "./daes-design-state.js";
export function applyBrandKit(layers,kit){
 if(!kit||typeof kit.name!=="string"||!kit.name.trim()||kit.name.length>120||typeof kit.primary!=="string"||typeof kit.text!=="string"||![kit.primary,kit.text].every(c=>/^#[0-9a-fA-F]{6}$/.test(c)))throw Error("Invalid brand kit");
 return createDesignState(createDesignState(layers).snapshot().map(o=>({...o,fill:o.kind==="text"?kit.text:kit.primary}))).snapshot();
}
