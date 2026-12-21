// Pure state controller for contextual GUI help. No DOM or network dependency.
export function createContextHelp(){
 let hovered=null,focused=null,pinned=null;
 const valid=v=>v===null||(typeof v==="string"&&v.trim().length>0&&v.length<=4000);
 return {
  hover(v){if(!valid(v))throw Error("Invalid help text");hovered=v;return this.current()},
  focus(v){if(!valid(v))throw Error("Invalid help text");focused=v;return this.current()},
  toggle(v){if(!valid(v)||v===null)throw Error("Invalid help text");pinned=pinned===v?null:v;return this.current()},
  reset(){hovered=focused=pinned=null;return this.current()},
  current(){return {text:pinned??focused??hovered,pinned:pinned!==null}}
 };
}
