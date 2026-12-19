const rad=x=>x*Math.PI/180;
const deg=x=>x*180/Math.PI;
export function standardAtmosphere(altitudeMeters){
 if(!Number.isFinite(altitudeMeters)||altitudeMeters<0||altitudeMeters>11000)throw new Error("Troposphere altitude must be 0–11000 m");
 const temperatureK=288.15-0.0065*altitudeMeters;
 const pressurePa=101325*(temperatureK/288.15)**(9.80665/(287.05*0.0065));
 return {temperatureK,temperatureC:temperatureK-273.15,pressurePa,densityKgM3:pressurePa/(287.05*temperatureK),assumptions:"Dry standard troposphere, not observed weather",trainingOnly:true};
}
export function greatCircle({from,to}={}){
 for(const p of [from,to])if(!Number.isFinite(p?.lat)||!Number.isFinite(p?.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180)throw new Error("Invalid coordinates");
 const a=rad(from.lat),b=rad(to.lat),d=rad(to.lon-from.lon);
 const h=Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin(d/2)**2;
 const central=2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
 const y=Math.sin(d)*Math.cos(b),x=Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d);
 const initialBearingDegrees=central<1e-10||Math.PI-central<1e-10||Math.abs(from.lat)===90?null:(deg(Math.atan2(y,x))+360)%360;
 return {distanceNm:6371008.8*central/1852,initialBearingDegrees,assumptions:"Spherical Earth, true bearing, no wind or route constraints",trainingOnly:true};
}
