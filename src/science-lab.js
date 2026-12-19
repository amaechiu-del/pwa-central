const bounded=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
export function projectile({speed,angleDegrees,gravity=9.81,steps=40}={}){
 if(!bounded(speed,0.01,1000)||!bounded(angleDegrees,0,90)||!bounded(gravity,0.01,100)||!Number.isInteger(steps)||steps<1||steps>1000)throw new Error("Invalid projectile parameters");
 const angle=angleDegrees*Math.PI/180,vx=speed*Math.cos(angle),vy=speed*Math.sin(angle),flightTime=2*vy/gravity;
 return {flightTime,range:vx*flightTime,maxHeight:vy*vy/(2*gravity),samples:Array.from({length:steps+1},(_,i)=>{const t=flightTime*i/steps;return {t,x:vx*t,y:Math.max(0,vy*t-gravity*t*t/2)};}),assumptions:"Level ground, no drag, constant gravity; SI units",reviewRequired:true};
}
export function ohmLaw({voltage,resistance}={}){
 if(!bounded(voltage,0,1000)||!bounded(resistance,0.001,1000000000))throw new Error("Invalid circuit parameters");
 const current=voltage/resistance;
 return {current,power:voltage*current,units:{current:"A",power:"W"},assumptions:"Ideal resistor; mathematical model only",reviewRequired:true};
}
export function refraction({incidentDegrees,n1,n2}={}){
 if(!bounded(incidentDegrees,0,90)||!bounded(n1,1,5)||!bounded(n2,1,5))throw new Error("Invalid optical parameters");
 const ratio=n1/n2*Math.sin(incidentDegrees*Math.PI/180);
 return {totalInternalReflection:ratio>1+1e-12,refractedDegrees:ratio>1+1e-12?null:Math.asin(Math.min(1,ratio))*180/Math.PI,criticalDegrees:n1>n2?Math.asin(n2/n1)*180/Math.PI:null,reviewRequired:true};
}
