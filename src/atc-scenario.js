import {radarPosition} from "./loading-radar.js";
export function scenarioFrame(targets,elapsedSeconds){
 if(!Array.isArray(targets)||targets.length>100)throw new Error("Invalid targets");
 const ids=new Set();
 return targets.map(t=>{if(typeof t.id!=="string"||!t.id.trim()||ids.has(t.id)||!Number.isFinite(t.altitudeFeet)||t.altitudeFeet<0||t.altitudeFeet>60000)throw new Error("Invalid target");ids.add(t.id);return {id:t.id,altitudeFeet:t.altitudeFeet,...radarPosition({...t,elapsedSeconds})};});
}
export function proximityExercise(frame,{horizontalNm,verticalFeet}={}){
 if(!Array.isArray(frame)||frame.length>100||!Number.isFinite(horizontalNm)||horizontalNm<=0||!Number.isFinite(verticalFeet)||verticalFeet<=0)throw new Error("Invalid exercise");
 const pairs=[];
 for(let i=0;i<frame.length;i++)for(let j=i+1;j<frame.length;j++){const a=frame[i],b=frame[j];if(![a.eastNm,a.northNm,a.altitudeFeet,b.eastNm,b.northNm,b.altitudeFeet].every(Number.isFinite))throw new Error("Invalid frame");const h=Math.hypot(a.eastNm-b.eastNm,a.northNm-b.northNm),v=Math.abs(a.altitudeFeet-b.altitudeFeet);if(h<horizontalNm&&v<verticalFeet)pairs.push({ids:[a.id,b.id],horizontalNm:h,verticalFeet:v});}
 return {pairs,trainingOnly:true,operationalSeparationAssessment:false};
}
