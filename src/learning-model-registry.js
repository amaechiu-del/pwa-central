// Fixed, local, reviewed-code candidates. Document/model text cannot define
// executable controls or import code. All results are educational drafts.
import {fractionModel} from "./visual-aid-spec.js";
import {uniformAcceleration} from "./educational-svg.js";
import {projectile,ohmLaw,refraction} from "./science-lab.js";
import {waveModel,monohybridCross} from "./science-models.js";
import {scenarioFrame} from "./atc-scenario.js";

const number=(key,label,min,max,step,value)=>({key,label,kind:"number",min,max,step,value});
const select=(key,label,options,value)=>({key,label,kind:"select",options,value});
const fmt=n=>String(Math.round(n*1000)/1000);
const metric=(label,value,unit="")=>({label,value:String(value),unit});
const frac=(a,b)=>number(a,b,0,12,1,1);
const denom=(a,b)=>number(a,b,1,12,1,2);
const definitions=new Map([
 ["equivalent-fractions",{title:"Equivalent fraction bars",type:"diagram",
  controls:[frac("numerator","Numerator"),denom("denominator","Denominator"),number("scale","Scale factor",2,4,1,2)],
  assumptions:"Equal-sized wholes; multiply both numerator and denominator by the same positive integer.",
  run:p=>{const a=fractionModel(p.numerator,p.denominator),b=fractionModel(p.numerator*p.scale,p.denominator*p.scale);
   return {metrics:[metric("First fraction",a.numerator+"/"+a.denominator),metric("Equivalent fraction",b.numerator+"/"+b.denominator)],
    graphic:{kind:"bars",bars:[a,b]}};}}],
 ["fraction-number-line",{title:"Compare fractions on a number line",type:"diagram",
  controls:[frac("a","First numerator"),denom("b","First denominator"),{...frac("c","Second numerator"),value:2},{...denom("d","Second denominator"),value:3}],
  assumptions:"Proper or unit fractions on the interval from zero to one.",
  run:p=>{fractionModel(p.a,p.b);fractionModel(p.c,p.d);
   const relation=p.a*p.d===p.c*p.b?"=":p.a*p.d<p.c*p.b?"<":">";
   return {metrics:[metric("Comparison",p.a+"/"+p.b+" "+relation+" "+p.c+"/"+p.d)],
    graphic:{kind:"number-line",fractions:[{label:p.a+"/"+p.b,value:p.a/p.b},{label:p.c+"/"+p.d,value:p.c/p.d}]}};}}],
 ["fraction-quantity",{title:"Fraction of a quantity",type:"diagram",
  controls:[number("groups","Equal groups",1,8,1,4),number("perGroup","Counters per group",1,6,1,3),number("selected","Selected groups",0,8,1,3)],
  assumptions:"Every group contains the same whole number of counters.",
  run:p=>{fractionModel(p.selected,p.groups);
   return {metrics:[metric("Total counters",p.groups*p.perGroup),metric("Selected counters",p.selected*p.perGroup),metric("Fraction",p.selected+"/"+p.groups)],
    graphic:{kind:"counters",...p}};}}],
 ["uniform-motion",{title:"Constant acceleration",type:"virtual-lab",animated:true,
  controls:[number("initialVelocity","Initial velocity (m/s)",0,20,1,0),number("acceleration","Acceleration (m/s²)",0,5,0.5,2),number("duration","Duration (s)",1,20,1,10)],
  assumptions:"One-dimensional motion with constant acceleration; idealized SI model.",
  run:p=>{const r=uniformAcceleration({...p,steps:80}),last=r.samples.at(-1);
   return {metrics:[metric("Final velocity",fmt(last.velocity),"m/s"),metric("Displacement",fmt(last.displacement),"m")],
    graphic:{kind:"curve",xLabel:"Time (s)",yLabel:"Displacement (m)",samples:r.samples.map(s=>[s.t,s.displacement])}};}}],
 ["projectile",{title:"Ball trajectory in a virtual laboratory",type:"virtual-lab",animated:true,
  controls:[number("speed","Initial speed (m/s)",1,20,1,10),number("angleDegrees","Launch angle (°)",10,80,1,45)],
  assumptions:"Idealized ball on level ground, no air resistance, gravity 9.81 m/s²; not a real-world targeting tool.",
  run:p=>{const r=projectile({...p,steps:80});
   return {metrics:[metric("Flight time",fmt(r.flightTime),"s"),metric("Horizontal displacement",fmt(r.range),"m"),metric("Maximum height",fmt(r.maxHeight),"m")],
    graphic:{kind:"curve",xLabel:"Horizontal position (m)",yLabel:"Height (m)",samples:r.samples.map(s=>[s.x,s.y])}};}}],
 ["ohm-law",{title:"Ideal resistor model",type:"virtual-lab",
  controls:[number("voltage","Model voltage (V)",0,12,1,6),number("resistance","Model resistance (Ω)",1,24,1,3)],
  assumptions:"Mathematical ideal-resistor model only; not instructions for wiring electrical equipment.",
  run:p=>{const r=ohmLaw(p);return {metrics:[metric("Current",fmt(r.current),"A"),metric("Power",fmt(r.power),"W")],
    graphic:{kind:"resistor",voltage:p.voltage,resistance:p.resistance,current:fmt(r.current)}};}}],
 ["wave",{title:"Wave properties",type:"virtual-lab",animated:true,
  controls:[number("frequency","Frequency (Hz)",1,20,1,4),number("speed","Wave speed (m/s)",1,20,1,12),number("amplitude","Amplitude (m)",0,3,0.25,1)],
  assumptions:"One ideal sinusoidal cycle at a specified wave speed.",
  run:p=>{const r=waveModel({...p,steps:80});return {metrics:[metric("Wavelength",fmt(r.wavelength),"m"),metric("Period",fmt(r.period),"s")],
    graphic:{kind:"curve",xLabel:"Position (m)",yLabel:"Displacement (m)",samples:r.samples.map(s=>[s.phase*r.wavelength,s.value])}};}}],
 ["refraction",{title:"Refraction and reflection",type:"virtual-lab",
  controls:[number("incidentDegrees","Incident angle (°)",0,85,1,30),number("n1","First refractive index",1,2,0.05,1),number("n2","Second refractive index",1,2,0.05,1.5)],
  assumptions:"Ideal planar boundary, angles measured from the normal; no dispersion.",
  run:p=>{const r=refraction(p);return {metrics:[metric("Refracted angle",r.refractedDegrees===null?"Total internal reflection":fmt(r.refractedDegrees),r.refractedDegrees===null?"":"°"),
   metric("Critical angle",r.criticalDegrees===null?"Not applicable":fmt(r.criticalDegrees),r.criticalDegrees===null?"":"°")],
    graphic:{kind:"rays",incident:p.incidentDegrees,refracted:r.refractedDegrees,reflected:r.totalInternalReflection}};}}],
 ["genetics",{title:"Monohybrid inheritance",type:"virtual-lab",
  controls:[select("parent1","First parent",["AA","Aa","aa"],"Aa"),select("parent2","Second parent",["AA","Aa","aa"],"Aa")],
  assumptions:"Single locus, complete dominance and equal gamete probabilities; simplified hypothetical inheritance.",
  run:p=>{const r=monohybridCross(p.parent1,p.parent2);return {metrics:Object.entries(r.genotypePercent).map(([k,v])=>metric(k,v,"%")),
    graphic:{kind:"punnett",parents:[p.parent1,p.parent2],cells:r.cells}};}}],
 ["flight-progress",{title:"Synthetic flight progress",type:"simulation",
  controls:[number("elapsedSeconds","Simulated elapsed time (s)",0,120,1,0)],
  assumptions:"Two fictional targets in idealized steady straight-line motion. No real traffic, separation minima, clearances or operational assessment.",
  run:p=>{const targets=[{id:"A",eastNm:-3,northNm:-1,altitudeFeet:5000,trackDegrees:90,speedKnots:120},
   {id:"B",eastNm:2,northNm:3,altitudeFeet:6000,trackDegrees:180,speedKnots:90}];
   const frame=scenarioFrame(targets,p.elapsedSeconds);return {metrics:frame.map(t=>metric("Fictional target "+t.id,fmt(t.eastNm)+" E / "+fmt(t.northNm)+" N","NM")),
    graphic:{kind:"flight",targets:frame.map(t=>({id:t.id,eastNm:t.eastNm,northNm:t.northNm}))}};}}]
]);
export function listLearningModels(){
 return [...definitions.keys()].map(getLearningModel);
}
export function getLearningModel(id){
 const d=definitions.get(id);
 if(!d)throw Error("Unsupported learning model");
 const {run,...descriptor}=d;
 return structuredClone({id,...descriptor,animated:d.animated===true,trainingOnly:true,publicationAllowed:false});
}
export function runLearningModel(id,parameters={}){
 const d=definitions.get(id);
 if(!d||!parameters||typeof parameters!=="object"||Array.isArray(parameters)||
   Object.keys(parameters).some(k=>!d.controls.some(c=>c.key===k)))throw Error("Invalid learning model parameters");
 const values={};
 for(const c of d.controls){
   const v=Object.hasOwn(parameters,c.key)?parameters[c.key]:c.value;
   if(c.kind==="select"? !c.options.includes(v):
      !Number.isFinite(v)||v<c.min||v>c.max||Math.abs((v-c.min)/c.step-Math.round((v-c.min)/c.step))>1e-7)
      throw Error("Out-of-range learning model parameter: "+c.key);
   values[c.key]=v;
 }
 const output=d.run(values);
 return {modelId:id,values,assumptions:d.assumptions,...output,trainingOnly:true,
  reviewRequired:true,publicationAllowed:false,officialAlignmentVerified:false};
}
