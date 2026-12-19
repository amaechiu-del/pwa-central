import {mountPracticePerformance} from "./practice-performance-ui.js";
import {openPracticeBankStore} from "./practice-bank-store.js";
import {recoverPracticeSession} from "./practice-recovery.js";
export async function mountRecoverablePractice({form,result,questions,partition,attemptId,durationSeconds}){
 const pointer="domislink-practice:"+JSON.stringify([partition,attemptId]);
 const selected=localStorage.getItem(pointer)||attemptId;
 const banks=await openPracticeBankStore({partition});
 try{await banks.associate(selected,questions);const snapshot=await banks.load(selected);if(!snapshot)throw Error("Missing bank snapshot");questions=snapshot.bank;}finally{banks.close();}
 const session=await recoverPracticeSession({partition,attemptId:selected,questions,durationSeconds});
 const status=document.createElement("p");status.setAttribute("role","status");form.prepend(status);
 const history=document.createElement("section");history.setAttribute("aria-label","Practice history");form.after(history);
 const refreshHistory=()=>mountPracticePerformance({root:history,partition}).catch(()=>{history.textContent="Practice history unavailable.";});
 const fields=new Map();let interval,queue=Promise.resolve();
 function render(a){
 const submitted=a.status==="submitted";
 for(const q of questions){const field=fields.get(q.id);const answer=a.answers.find(x=>x.questionId===q.id);for(const input of field.querySelectorAll("input")){input.checked=answer?.optionIndex===Number(input.value);input.disabled=submitted;}}
 button.disabled=submitted;retake.hidden=!submitted;
 status.textContent=submitted?"Practice submitted ("+a.submissionReason+")":"Time remaining: "+Math.max(0,Math.ceil((a.deadline-a.lastObservedAt)/1000))+" seconds";
 if(submitted){clearInterval(interval);result.replaceChildren();let score=0;for(const q of questions){const correct=a.answers.find(x=>x.questionId===q.id)?.optionIndex===q.correctIndex;if(correct)score++;const p=document.createElement("p");p.textContent=(correct?"Correct: ":"Review: ")+q.explanation;result.append(p);}const strong=document.createElement("strong");strong.textContent=score+" / "+questions.length;result.prepend(strong);void refreshHistory();}
 }
 function run(work){queue=queue.then(async()=>render(await work())).catch(()=>{clearInterval(interval);status.textContent="Examination storage unavailable. Reload to recover.";for(const input of form.querySelectorAll("input,button"))input.disabled=true;});}
 for(const q of questions){const field=document.createElement("fieldset"),legend=document.createElement("legend");legend.textContent=q.prompt;field.append(legend);fields.set(q.id,field);q.options.forEach((option,i)=>{const label=document.createElement("label"),input=document.createElement("input");input.type="radio";input.name=q.id;input.value=String(i);input.addEventListener("change",()=>run(()=>session.answer(q.id,i)));label.append(input,option);field.append(label,document.createElement("br"));});form.append(field);}
 const button=document.createElement("button");button.type="submit";button.textContent="Score practice";form.append(button);
 const retake=document.createElement("button");retake.type="button";retake.textContent="Start new practice attempt";retake.hidden=true;form.append(retake);
 retake.addEventListener("click",()=>{retake.disabled=true;try{localStorage.setItem(pointer,crypto.randomUUID());session.close();location.reload();}catch{retake.disabled=false;status.textContent="Unable to start a new attempt."; }});
 form.addEventListener("submit",e=>{e.preventDefault();run(()=>session.submit());});
 if(session.attempt.status!=="submitted")void refreshHistory();
 render(session.attempt);if(session.attempt.status==="active")interval=setInterval(()=>run(()=>session.refresh()),1000);
 return session;
}
