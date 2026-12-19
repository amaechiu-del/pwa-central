const wrap=x=>((x+180)%360+360)%360-180;
const angle=x=>Number.isFinite(x)&&x>=0&&x<360;
const clamp=x=>Math.max(-1,Math.min(1,x));
export function vorIndication({radial,course,signalValid=true}={}){
 if(!angle(radial)||!angle(course)||typeof signalValid!=="boolean")throw new Error("Invalid VOR input");
 if(!signalValid)return {flag:"OFF",deviation:null,trainingOnly:true};
 const delta=wrap(radial-course);
 if(Math.abs(Math.abs(delta)-90)<1e-9)return {flag:"OFF",deviation:null,trainingOnly:true};
 const flag=Math.abs(delta)<90?"FROM":"TO";
 const error=flag==="FROM"?delta:wrap(delta+180);
 return {flag,courseErrorDegrees:error,deviation:clamp(-error/10),trainingOnly:true,assumptions:"Ideal angular geometry; positive needle displacement is right"};
}
export function ilsIndication({localizerErrorDegrees,glideErrorDegrees,signalValid=true}={}){
 if(![localizerErrorDegrees,glideErrorDegrees].every(x=>Number.isFinite(x)&&Math.abs(x)<=90)||typeof signalValid!=="boolean")throw new Error("Invalid ILS input");
 if(!signalValid)return {flag:"OFF",localizer:null,glideSlope:null,trainingOnly:true};
 return {flag:"VALID",localizer:clamp(-localizerErrorDegrees/2.5),glideSlope:clamp(-glideErrorDegrees/0.7),trainingOnly:true,assumptions:"Illustrative angular scales only; positive errors mean right of course or above path; not receiver signal modeling"};
}
