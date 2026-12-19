export async function createPracticeBankVersion(questions,cryptoProvider=globalThis.crypto){
 if(!Array.isArray(questions)||!questions.length||questions.length>1000)throw Error("Invalid question bank");
 const ids=new Set();
 const bank=questions.map(q=>{if(typeof q.id!=="string"||!q.id||ids.has(q.id)||typeof q.prompt!=="string"||!Array.isArray(q.options)||q.options.length<2||q.options.some(x=>typeof x!=="string")||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>=q.options.length||typeof q.explanation!=="string"||q.classification!=="original-practice")throw Error("Invalid practice question");ids.add(q.id);return {id:q.id,prompt:q.prompt,options:[...q.options],correctIndex:q.correctIndex,explanation:q.explanation,classification:q.classification};});
 const bytes=new TextEncoder().encode(JSON.stringify(bank));
 const digest=await cryptoProvider.subtle.digest("SHA-256",bytes);
 return {schemaVersion:1,version:Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join(""),bank,officialResult:false};
}
export async function verifyPracticeBankVersion(snapshot,cryptoProvider=globalThis.crypto){
 if(snapshot?.schemaVersion!==1||snapshot.officialResult!==false)return false;
 try{return (await createPracticeBankVersion(snapshot.bank,cryptoProvider)).version===snapshot.version;}catch{return false;}
}
