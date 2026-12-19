export function weightBalance(stations){
 if(!Array.isArray(stations)||!stations.length||stations.length>200)throw new Error("Invalid stations");
 let weight=0,moment=0;const ids=new Set();
 for(const s of stations){if(typeof s.id!=="string"||!s.id.trim()||ids.has(s.id)||!Number.isFinite(s.weightKg)||s.weightKg<0||s.weightKg>1e6||!Number.isFinite(s.armMeters)||Math.abs(s.armMeters)>100)throw new Error("Invalid station");ids.add(s.id);weight+=s.weightKg;moment+=s.weightKg*s.armMeters;}
 if(weight<=0)throw new Error("Total weight must be positive");
 return {weightKg:weight,momentKgM:moment,cgMeters:moment/weight,withinEnvelope:null,trainingOnly:true};
}
export function radarPosition({eastNm,northNm,trackDegrees,speedKnots,elapsedSeconds}={}){
 if(![eastNm,northNm,trackDegrees,speedKnots,elapsedSeconds].every(Number.isFinite)||Math.abs(eastNm)>500||Math.abs(northNm)>500||trackDegrees<0||trackDegrees>=360||speedKnots<0||speedKnots>1000||elapsedSeconds<0||elapsedSeconds>3600)throw new Error("Invalid synthetic target");
 const distance=speedKnots*elapsedSeconds/3600,angle=trackDegrees*Math.PI/180;
 const east=eastNm+distance*Math.sin(angle),north=northNm+distance*Math.cos(angle);
 return {eastNm:east,northNm:north,rangeNm:Math.hypot(east,north),bearingDegrees:east===0&&north===0?null:(Math.atan2(east,north)*180/Math.PI+360)%360,trainingOnly:true};
}
