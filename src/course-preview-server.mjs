import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,join} from "node:path";
const root=resolve("dist-offline-course");
const inventory=JSON.parse(await readFile(join(root,"release-inventory.json"),"utf8"));
const files=new Set(inventory.entries.map(e=>e.path));
const types={html:"text/html; charset=utf-8",css:"text/css",js:"text/javascript",json:"application/json",webmanifest:"application/manifest+json",png:"image/png"};
const server=createServer(async(req,res)=>{
 const path=req.url==="/"? "index.html":req.url?.slice(1);
 if(req.method!=="GET"||!files.has(path)||! /^[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(path)||path.includes("..")){res.writeHead(404);res.end();return;}
 try{const bytes=await readFile(join(root,path));res.writeHead(200,{"Content-Type":types[path.split(".").pop()]||"application/octet-stream","Cache-Control":"public, max-age=0","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});res.end(bytes);}catch{res.writeHead(404);res.end();}
});
server.listen(8788,"127.0.0.1",()=>console.log("Local draft preview: http://127.0.0.1:8788"));
