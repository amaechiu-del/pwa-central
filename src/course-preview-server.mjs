import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,join} from "node:path";
const customDir=process.env.DOMISLINK_PREVIEW_DIR;
const root=resolve(customDir||"dist-offline-course");
const port=Number(process.env.DOMISLINK_PREVIEW_PORT??8788);
if(!Number.isInteger(port)||port<0||port>65535)throw Error("Invalid preview port");
const inventory=JSON.parse(await readFile(join(root,"release-inventory.json"),"utf8"));
const files=new Set(inventory.entries.map(e=>e.path));
const types={html:"text/html; charset=utf-8",css:"text/css",js:"text/javascript",json:"application/json",webmanifest:"application/manifest+json",png:"image/png",svg:"image/svg+xml"};
const server=createServer(async(req,res)=>{
 const path=req.url==="/"? "index.html":req.url?.slice(1);
 if(req.method!=="GET"||!files.has(path)||! /^[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(path)||path.includes("..")){res.writeHead(404);res.end();return;}
 try{const bytes=await readFile(join(root,path));res.writeHead(200,{"Content-Type":types[path.split(".").pop()]||"application/octet-stream","Cache-Control":customDir?"private, no-store":"public, max-age=0","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});res.end(bytes);}catch{res.writeHead(404);res.end();}
});
server.listen(port,"127.0.0.1",()=>console.log("Local draft preview: http://127.0.0.1:"+server.address().port));
