// Pure layout state; never stores tenant records or grants access.
export function moveWidget(ids,id,destination){
 if(!Array.isArray(ids)||ids.length>100||ids.some(x=>typeof x!=="string"||!x||x.length>100)||new Set(ids).size!==ids.length||!ids.includes(id)||!Number.isInteger(destination)||destination<0||destination>=ids.length)throw Error("Invalid widget move");
 const next=ids.filter(x=>x!==id);next.splice(destination,0,id);return next;
}
