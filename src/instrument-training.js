const finite=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const wrap=v=>((v+180)%360+360)%360-180;
export function attitudeIndication({pitch,roll}={}){
 if(!finite(pitch,-90,90)||!finite(roll,-180,180))throw new Error("Invalid attitude");
 return {pitchDegrees:pitch,rollDegrees:roll,horizonRotationDegrees:-roll,trainingOnly:true};
}
export function dmeSlantRange({horizontalNm,verticalFeet}={}){
 if(!finite(horizontalNm,0,500)||!finite(verticalFeet,-60000,60000))throw new Error("Invalid range inputs");
 return {slantRangeNm:Math.hypot(horizontalNm,verticalFeet*0.3048/1852),trainingOnly:true,assumptions:"Flat geometry, no propagation effects"};
}
export function relativeBearing({heading,bearingToStation}={}){
 if(!finite(heading,0,359.999999)||!finite(bearingToStation,0,359.999999))throw new Error("Invalid bearing");
 return {relativeBearingDegrees:(bearingToStation-heading+360)%360,signedDeviationDegrees:wrap(bearingToStation-heading),trainingOnly:true,assumptions:"Both directions use the same north reference"};
}
