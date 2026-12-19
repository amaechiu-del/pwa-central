const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
export async function createReleaseInventory(pkg,cryptoProvider=globalThis.crypto){
 if(pkg?.publicationAllowed!==false||!pkg.files||typeof pkg.files!=="object"||!cryptoProvider?.subtle)throw new Error("Invalid draft package");
 const paths=Object.keys(pkg.files).sort();
 if(!paths.length||paths.length>1000)throw new Error("Invalid file count");
 const entries=[];
 for(const path of paths){
 if(!/^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*(?:\/[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*)*$/.test(path))throw new Error("Unsafe file path");
 const value=pkg.files[path],bytes=typeof value==="string"?new TextEncoder().encode(value):value;
 if(!(bytes instanceof Uint8Array)||bytes.length>20*1024*1024)throw new Error("Invalid file");
 entries.push({path,byteLength:bytes.length,sha256:hex(await cryptoProvider.subtle.digest("SHA-256",bytes))});
 }
 return {schemaVersion:1,entries,releaseId:hex(await cryptoProvider.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(entries)))),publicationAllowed:false};
}
export async function verifyReleaseInventory(pkg,inventory,cryptoProvider=globalThis.crypto){
 const actual=await createReleaseInventory(pkg,cryptoProvider);
 return inventory?.schemaVersion===1&&inventory.publicationAllowed===false&&inventory.releaseId===actual.releaseId&&JSON.stringify(inventory.entries)===JSON.stringify(actual.entries);
}
