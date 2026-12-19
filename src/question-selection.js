export function selectPracticeQuestions(bank,{count=bank?.length,random=Math.random,shuffleOptions=true}={}){
 if(!Array.isArray(bank)||!Number.isSafeInteger(count)||count<1||count>bank.length)throw Error("Invalid question count");
 const ids=new Set();
 for(const q of bank){if(typeof q?.id!=="string"||!q.id||ids.has(q.id)||!Array.isArray(q.options)||q.options.length<2||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>=q.options.length)throw Error("Invalid question bank");ids.add(q.id);}
 function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const r=random();if(!Number.isFinite(r)||r<0||r>=1)throw Error("Invalid random source");const j=Math.floor(r*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 return shuffle(bank).slice(0,count).map(q=>{const order=shuffleOptions?shuffle(q.options.map((_,i)=>i)):q.options.map((_,i)=>i);return {...q,options:order.map(i=>q.options[i]),correctIndex:order.indexOf(q.correctIndex)};});
}
