import {createDesignState} from "./daes-design-state.js";
const templates={announcement:[{id:"background",kind:"rectangle",label:"",x:0,y:0,width:1000,height:1000,fill:"#172554"},{id:"headline",kind:"text",label:"Your announcement",x:80,y:100,width:840,height:140,fill:"#ffffff",fontSize:48}],promotion:[{id:"background",kind:"rectangle",label:"",x:0,y:0,width:1000,height:1000,fill:"#0f766e"},{id:"headline",kind:"text",label:"Special offer",x:80,y:100,width:840,height:140,fill:"#ffffff",fontSize:64}]};
export function loadDesignTemplate(id){if(!Object.hasOwn(templates,id))throw Error("Unknown template");return createDesignState(templates[id]).snapshot()}
export function listDesignTemplates(){return Object.keys(templates)}
