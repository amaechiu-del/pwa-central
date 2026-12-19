const rad=x=>x*Math.PI/180;
const deg=x=>x*180/Math.PI;
export function windTriangle({track,tas,windFrom,windSpeed}={}){
 if(![track,tas,windFrom,windSpeed].every(Number.isFinite)||track<0||track>=360||windFrom<0||windFrom>=360||tas<=0||tas>1000||windSpeed<0||windSpeed>500)throw new Error("Invalid wind triangle input");
 const relative=rad(windFrom-track),crosswind=windSpeed*Math.sin(relative),headwind=windSpeed*Math.cos(relative);
 if(Math.abs(crosswind)>=tas)return {status:"unachievable",trainingOnly:true};
 const correction=Math.asin(crosswind/tas),groundSpeed=tas*Math.cos(correction)-headwind;
 if(groundSpeed<=0)return {status:"unachievable",trainingOnly:true};
 return {status:"solved",heading:(track+deg(correction)+360)%360,correctionDegrees:deg(correction),groundSpeed,crosswind,headwind,trainingOnly:true,assumptions:"Steady horizontal wind, true directions, speeds in knots"};
}
export function equivalentAirspeed({tas,density}={}){
 if(!Number.isFinite(tas)||tas<0||tas>1000||!Number.isFinite(density)||density<=0||density>2)throw new Error("Invalid airspeed inputs");
 return {eas:tas*Math.sqrt(density/1.225),trainingOnly:true,assumptions:"Density relationship only; not IAS or CAS conversion"};
}
