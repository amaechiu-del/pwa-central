// Original practice activity state; no official scoring or server credit.
export function createMatchingActivity(pairs){
 if(!Array.isArray(pairs)||!pairs.length||pairs.length>100||pairs.some(p=>typeof p?.left!=="string"||!p.left||typeof p.right!=="string"||!p.right)||new Set(pairs.map(p=>p.left)).size!==pairs.length||new Set(pairs.map(p=>p.right)).size!==pairs.length)throw Error("Invalid matching pairs");
 const expected=new Map(pairs.map(p=>[p.left,p.right])),right=new Set(expected.values()),answers=new Map();
 return {match(l,r){if(!expected.has(l)||!right.has(r))throw Error("Unknown item");for(const [k,v] of answers)if(v===r)answers.delete(k);answers.set(l,r)},reset(){answers.clear()},result(){return {answered:answers.size,total:expected.size,correct:[...answers].filter(([l,r])=>expected.get(l)===r).length,officialResult:false}}};
}
