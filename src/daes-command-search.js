// Search only host-supplied, already-authorized command descriptors.
export function searchCommands(commands,query="",limit=12){
 if(!Array.isArray(commands)||commands.length>500||typeof query!=="string"||query.length>200||!Number.isInteger(limit)||limit<1||limit>50)throw Error("Invalid command search");
 const ids=new Set(),terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return commands.map(c=>{if(typeof c?.id!=="string"||!c.id||ids.has(c.id)||typeof c.label!=="string"||!c.label.trim()||c.label.length>200||typeof (c.keywords??"")!=="string")throw Error("Invalid command");ids.add(c.id);return c})
 .filter(c=>c.enabled===true&&terms.every(t=>(c.label+" "+(c.keywords??"")).toLowerCase().includes(t)))
 .sort((a,b)=>Number(b.label.toLowerCase().startsWith(query.trim().toLowerCase()))-Number(a.label.toLowerCase().startsWith(query.trim().toLowerCase()))||a.label.localeCompare(b.label))
 .slice(0,limit).map(c=>({id:c.id,label:c.label}));
}
