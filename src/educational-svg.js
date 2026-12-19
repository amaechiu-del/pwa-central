import {fractionModel} from "./visual-aid-spec.js";
export function renderFractionSvg(numerator,denominator){
 const model=fractionModel(numerator,denominator);
 const width=600,height=80,segment=width/denominator;
 const bars=model.segments.map(s=>'<rect x="'+(s.index*segment)+'" y="10" width="'+segment+'" height="60" fill="'+(s.shaded?"#2563eb":"#e2e8f0")+'" stroke="#334155"/>').join("");
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+model.altText+'"><title>'+model.altText+'</title>'+bars+'</svg>';
}
export function uniformAcceleration({initialVelocity,acceleration,duration,steps=20}={}){
 if(![initialVelocity,acceleration,duration].every(Number.isFinite)||Math.abs(initialVelocity)>10000||Math.abs(acceleration)>1000||duration<=0||duration>3600||!Number.isInteger(steps)||steps<1||steps>1000)throw new Error("Invalid motion parameters");
 return {units:{time:"s",velocity:"m/s",displacement:"m"},assumption:"Constant acceleration in one dimension",samples:Array.from({length:steps+1},(_,i)=>{const t=duration*i/steps;return {t,velocity:initialVelocity+acceleration*t,displacement:initialVelocity*t+0.5*acceleration*t*t};}),reviewRequired:true};
}
