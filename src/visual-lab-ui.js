// No data-driven markup or external code: only trusted renderLearningGraphic
// emits SVG. Metadata is inserted via textContent and controls are allowlisted.
import {getLearningModel,runLearningModel} from "./learning-model-registry.js";
import {renderLearningGraphic} from "./learning-graphics.js";
const $=id=>document.getElementById(id);
const picker=$("lab-picker"),status=$("load-status"),controls=$("controls"),graphic=$("graphic");
const progress=$("progress"),play=$("play"),error=$("model-error"),results=$("results");
let entries=[],selected,descriptor,values={},animationFrame=null,lastTime=null,startProgress=0;
function stop(){
 if(animationFrame!==null)cancelAnimationFrame(animationFrame);
 animationFrame=null;lastTime=null;play.textContent="Play";
}
function updateGraphic(){
 const svg=renderLearningGraphic(descriptor.id,values,Number(progress.value)/100);
 const xml=new DOMParser().parseFromString(svg,"image/svg+xml");
 if(xml.documentElement.localName!=="svg")throw Error("Diagram failed to render");
 graphic.replaceChildren(document.importNode(xml.documentElement,true));
}
function render(){
 try{
   const output=runLearningModel(descriptor.id,values);
   results.replaceChildren();
   for(const m of output.metrics){
     const dt=document.createElement("dt"),dd=document.createElement("dd");
     dt.textContent=m.label;dd.textContent=m.value+(m.unit?" "+m.unit:"");results.append(dt,dd);
   }
   $("model-assumptions").textContent=output.assumptions;
   updateGraphic();error.hidden=true;play.disabled=false;progress.disabled=false;
 }catch{
   stop();graphic.replaceChildren();results.replaceChildren();
   error.textContent="Choose values within the stated ranges. Selected parts cannot exceed the whole.";
   error.hidden=false;play.disabled=true;progress.disabled=true;
 }
}
function reset(){
 stop();values={...selected.parameters};progress.value="100";
 for(const c of descriptor.controls){$("control-"+c.key).value=String(values[c.key]);}
 render();
}
function show(index){
 stop();selected=entries[index];descriptor=getLearningModel(selected.modelId);
 $("lab-title").textContent=descriptor.title;
 $("lab-description").textContent=selected.description;
 $("lab-objective").textContent=selected.objective;
 $("initial-diagram").href="./visuals/"+selected.id+".svg";
 $("animation").hidden=!descriptor.animated;
 controls.replaceChildren();
 for(const c of descriptor.controls){
   const row=document.createElement("div"),label=document.createElement("label");
   row.className="control";label.textContent=c.label;label.htmlFor="control-"+c.key;
   const input=document.createElement(c.kind==="select"?"select":"input");
   input.id=label.htmlFor;
   if(c.kind==="select"){
     for(const v of c.options){const o=document.createElement("option");o.value=v;o.textContent=v;input.append(o);}
   }else{
     input.type="number";input.min=String(c.min);input.max=String(c.max);input.step=String(c.step);
   }
   input.addEventListener("input",()=>{stop();values[c.key]=c.kind==="select"?input.value:input.value===""?NaN:Number(input.value);render();});
   row.append(label,input);controls.append(row);
 }
 $("activity").hidden=false;reset();
}
function frame(time){
 if(lastTime===null)lastTime=time;
 const value=Math.min(100,startProgress+(time-lastTime)/30);
 progress.value=String(value);updateGraphic();
 
 if(value>=100){stop();return;}
 animationFrame=requestAnimationFrame(frame);
}
play.addEventListener("click",()=>{
 if(animationFrame!==null){stop();return;}
 if(Number(progress.value)>=100)progress.value="0";
 play.textContent="Pause";lastTime=null;startProgress=Number(progress.value);animationFrame=requestAnimationFrame(frame);
});
progress.addEventListener("input",()=>{stop();if(!error.hidden)return;updateGraphic();});
$("reset").addEventListener("click",reset);
picker.addEventListener("change",()=>show(Number(picker.value)));
try{
 const response=await fetch("./learning-visuals.json",{cache:"no-store"});
 if(!response.ok)throw Error("Activity data unavailable");
 const data=await response.json();
 if(data?.reviewStatus!=="pending"||data.publicationAllowed!==false||!Array.isArray(data.activities)||
    !data.activities.length||data.activities.length>100)throw Error("Invalid activity data");
 const seen=new Set();
 entries=data.activities.map(entry=>{
   if(!/^[A-Za-z0-9][A-Za-z0-9_-]{0,100}$/.test(entry.id)||seen.has(entry.id)||
     typeof entry.description!=="string"||typeof entry.objective!=="string"||
     !entry.parameters||entry.publicationAllowed!==false)throw Error("Invalid activity");
   seen.add(entry.id);runLearningModel(entry.modelId,entry.parameters);
   return entry;
 });
 entries.forEach((entry,i)=>{const option=document.createElement("option");option.value=String(i);option.textContent=getLearningModel(entry.modelId).title;picker.append(option);});
 picker.disabled=false;status.textContent=entries.length+" activities available";show(0);
}catch{status.textContent="Learning activities unavailable.";}
