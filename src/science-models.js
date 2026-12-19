export function waveModel({frequency,speed,amplitude=1,steps=80}={}){
 if(![frequency,speed,amplitude].every(Number.isFinite)||frequency<=0||frequency>1e9||speed<=0||speed>3e8||amplitude<0||amplitude>1e6||!Number.isInteger(steps)||steps<4||steps>1000)throw new Error("Invalid wave parameters");
 return {wavelength:speed/frequency,period:1/frequency,samples:Array.from({length:steps+1},(_,i)=>({phase:i/steps,value:amplitude*Math.sin(2*Math.PI*i/steps)})),reviewRequired:true};
}
export function molecularMass({atoms,atomicMasses}={}){
 if(!Array.isArray(atoms)||!atoms.length||atoms.length>118||!atomicMasses||typeof atomicMasses!=="object")throw new Error("Invalid composition");
 const seen=new Set();let mass=0;
 for(const {symbol,count} of atoms){if(!/^[A-Z][a-z]?$/.test(symbol)||seen.has(symbol)||!Number.isInteger(count)||count<1||count>10000||!Object.hasOwn(atomicMasses,symbol)||!Number.isFinite(atomicMasses[symbol])||atomicMasses[symbol]<=0||atomicMasses[symbol]>300)throw new Error("Invalid atom or mass");seen.add(symbol);mass+=count*atomicMasses[symbol];}
 return {mass,unit:"u",reviewRequired:true};
}
export function monohybridCross(parent1,parent2){
 if(!/^[Aa]{2}$/.test(parent1)||!/^[Aa]{2}$/.test(parent2))throw new Error("Expected A/a allele pairs");
 const cells=[...parent1].flatMap(a=>[...parent2].map(b=>[a,b].sort().join("")));
 const counts={AA:0,Aa:0,aa:0};for(const c of cells)counts[c]++;
 return {cells,genotypePercent:Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,v*25])),dominantPhenotypePercent:(counts.AA+counts.Aa)*25,assumptions:"Single locus, complete dominance, equal gamete probabilities",reviewRequired:true};
}
