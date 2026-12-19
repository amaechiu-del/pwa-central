import {deflateSync} from "node:zlib";
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(name,data){const type=Buffer.from(name),length=Buffer.alloc(4),crc=Buffer.alloc(4);length.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([type,data])));return Buffer.concat([length,type,data,crc]);}
export function createCourseIcon(size){
 if(![192,512].includes(size))throw Error("Unsupported icon size");
 const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=2;
 const raw=Buffer.alloc(size*(1+size*3));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const u=x/size,v=y/size;const book=u>=.27&&u<=.73&&v>=.33&&v<=.67&&Math.abs(u-.5)>.015;
 const p=y*(1+size*3)+1+x*3;raw.set(book?[255,255,255]:[19,49,87],p);
 }
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",deflateSync(raw)),chunk("IEND",Buffer.alloc(0))]);
}
export function createCourseIcons(){return {"icons/192.png":createCourseIcon(192),"icons/512.png":createCourseIcon(512)};}
