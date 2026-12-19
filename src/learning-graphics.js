import {getLearningModel,runLearningModel} from "./learning-model-registry.js";
const ink="#172c46",muted="#64748b",blue="#2563eb",teal="#0d9488",pale="#dce6f2";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
const num=n=>Math.round(n*1000)/1000;
const text=(x,y,label,attrs="")=>'<text x="'+num(x)+'" y="'+num(y)+'" fill="'+ink+'" font-size="14" font-family="system-ui,sans-serif" '+attrs+'>'+esc(label)+'</text>';
const line=(x1,y1,x2,y2,stroke=ink,width=1,dash="")=>'<line x1="'+num(x1)+'" y1="'+num(y1)+'" x2="'+num(x2)+'" y2="'+num(y2)+'" stroke="'+stroke+'" stroke-width="'+width+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
const circle=(x,y,r,fill)=>'<circle cx="'+num(x)+'" cy="'+num(y)+'" r="'+r+'" fill="'+fill+'"/>';
const rect=(x,y,w,h,fill,stroke=ink)=>'<rect x="'+num(x)+'" y="'+num(y)+'" width="'+num(w)+'" height="'+num(h)+'" fill="'+fill+'" stroke="'+stroke+'"/>';
function curve(g,progress){
 const left=70,top=24,width=500,height=170;
 const xs=g.samples.map(p=>p[0]),ys=g.samples.map(p=>p[1]);
 const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(0,...ys),rawYmax=Math.max(0,...ys),ymax=rawYmax===ymin?ymin+1:rawYmax;
 const px=x=>left+(x-xmin)/(xmax-xmin||1)*width;
 const py=y=>top+height-(y-ymin)/(ymax-ymin||1)*height;
 let s="";
 for(let i=0;i<=4;i++){const x=xmin+(xmax-xmin)*i/4,y=ymin+(ymax-ymin)*i/4;
   s+=line(px(x),top,px(x),top+height,pale)+text(px(x),top+height+18,num(x),'text-anchor="middle"');
   s+=line(left,py(y),left+width,py(y),pale)+text(left-8,py(y)+4,num(y),'text-anchor="end"');
 }
 s+=line(left,top+height,left+width,top+height)+line(left,top,left,top+height);
 s+='<polyline fill="none" stroke="'+blue+'" stroke-width="3" points="'+g.samples.map(p=>num(px(p[0]))+","+num(py(p[1]))).join(" ")+'"/>';
 const mark=g.samples[Math.round(progress*(g.samples.length-1))];
 s+=circle(px(mark[0]),py(mark[1]),6,teal);
 return s+text(320,240,g.xLabel,'text-anchor="middle"')+text(70,15,g.yLabel);
}
export function renderLearningGraphic(modelId,parameters={},progress=1){
 if(!Number.isFinite(progress)||progress<0||progress>1)throw Error("Invalid graphic progress");
 const model=getLearningModel(modelId),r=runLearningModel(modelId,parameters),g=r.graphic;
 let s="",h=260;
 switch(g.kind){
 case "bars":
  g.bars.forEach((bar,i)=>{
    const y=38+i*106,w=520/bar.denominator;
    s+=text(38,y-10,bar.numerator+"/"+bar.denominator);
    bar.segments.forEach(seg=>{s+=rect(38+seg.index*w,y,w,48,seg.shaded?blue:pale);});
  });break;
 case "number-line":
  s+=line(48,130,552,130,ink,3);
  for(let i=0;i<=4;i++){const x=48+i*126;s+=line(x,124,x,136,ink,2)+text(x,155,i===0?"0":i===4?"1":i+"/4",'text-anchor="middle"');}
  g.fractions.forEach((f,i)=>{const x=48+504*f.value,y=i===0?65:205,c=i===0?blue:teal;
    s+=line(x,130,x,y,c,2,"5 4")+circle(x,130,5,c)+text(Math.max(28,Math.min(572,x)),y+(i===0?-8:18),f.label,'text-anchor="middle"');});
  break;
 case "counters":
  for(let group=0;group<g.groups;group++){
    const x=35+(group%4)*142,y=24+Math.floor(group/4)*115;
    s+=rect(x,y,120,98,group<g.selected?"#dbeafe":"#f1f5f9",pale);
    for(let n=0;n<g.perGroup;n++)s+=circle(x+27+(n%3)*32,y+28+Math.floor(n/3)*34,11,group<g.selected?blue:muted);
  }break;
 case "curve":s=curve(g,progress);break;
 case "resistor":
  s+=line(70,130,210,130,ink,4)+rect(210,102,180,56,"#dbeafe")+line(390,130,530,130,ink,4);
  s+=text(300,135,g.resistance+" Ω",'text-anchor="middle"')+text(300,65,"Model voltage: "+g.voltage+" V",'text-anchor="middle"')+
   text(300,202,"Current: "+g.current+" A",'text-anchor="middle"');break;
 case "rays":{
  const x=300,y=130,len=108,angle=g.incident*Math.PI/180;
  s+=rect(25,20,550,110,"#eef6ff",pale)+rect(25,130,550,110,"#d8f5ee",pale);
  s+=line(25,y,575,y,ink,2)+line(x,20,x,240,muted,1,"5 5")+line(x-len*Math.sin(angle),y-len*Math.cos(angle),x,y,blue,3);
  const a=(g.reflected?g.incident:g.refracted)*Math.PI/180;
  s+=line(x,y,x+len*Math.sin(a),y+(g.reflected?-1:1)*len*Math.cos(a),teal,3);
  s+=text(42,43,"Medium 1")+text(42,228,"Medium 2")+text(410,45,"Normal: dashed");
  break;
 }
 case "punnett":
  for(let i=0;i<2;i++){s+=text(260+i*115,40,g.parents[1][i],'text-anchor="middle"')+text(177,96+i*83,g.parents[0][i],'text-anchor="middle"');}
  g.cells.forEach((c,i)=>{const x=203+(i%2)*115,y=55+Math.floor(i/2)*83;s+=rect(x,y,115,83,c==="aa"?pale:"#dbeafe")+text(x+57,y+47,c,'text-anchor="middle"');});
  break;
 case "flight":{
  const x=300,y=130,scale=24;
  s+=line(x,18,x,242,pale)+line(24,y,576,y,pale)+text(307,20,"N")+text(565,125,"E");
  for(const target of g.targets){const tx=x+target.eastNm*scale,ty=y-target.northNm*scale;
   s+=circle(tx,ty,6,blue)+text(tx+10,ty-8,target.id);}
  s+=text(30,247,"Synthetic positions — not operational");break;
 }
 default:throw Error("Unsupported graphic");
 }
 // Only controlled model output is interpolated, all text is XML-escaped.
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 '+h+'" role="img" aria-label="'+esc(model.title)+'"><title>'+
  esc(model.title)+'</title><desc>'+esc(r.metrics.map(m=>m.label+": "+m.value+" "+m.unit).join("; "))+'</desc>'+
  '<rect width="600" height="'+h+'" fill="#ffffff"/>'+s+'</svg>';
}
