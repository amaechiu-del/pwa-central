const escapeHtml=s=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const valid=s=>typeof s==="string"&&s.trim().length>0&&s.length<=100000;
export function createCoursePackage(course){
 if(course?.publicationAllowed!==false||!valid(course.moduleId)||!Array.isArray(course.lessons)||!course.lessons.length||course.lessons.length>500)throw new Error("Invalid draft course");
 const seen=new Set();
 const lessons=course.lessons.map(l=>{if(!valid(l.id)||seen.has(l.id)||!valid(l.title)||!valid(l.content))throw new Error("Invalid lesson");seen.add(l.id);return {id:l.id,title:l.title,content:l.content,exercise:typeof l.exercise==="string"?l.exercise:""};});
 const title=escapeHtml(course.moduleId);
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><link rel="stylesheet" href="course.css"></head><body><main><h1>'+title+'</h1><p>Draft training content — review required.</p><nav aria-label="Lessons">'+lessons.map((l,i)=>'<p><a href="#lesson-'+i+'">'+escapeHtml(l.title)+'</a></p>').join("")+'</nav>'+lessons.map((l,i)=>'<section id="lesson-'+i+'"><h2>'+escapeHtml(l.title)+'</h2><p>'+escapeHtml(l.content)+'</p><p>'+escapeHtml(l.exercise)+'</p></section>').join("")+'</main></body></html>';
 return {schemaVersion:1,moduleId:course.moduleId,publicationAllowed:false,files:{"index.html":html,"course.css":"body{font:1rem/1.6 system-ui,sans-serif;margin:0;color:#172033;background:#fff}main{max-width:48rem;margin:auto;padding:1.25rem}section{border-top:1px solid #ddd;padding:1rem 0;scroll-margin-top:1rem}a{color:#174ea6}section p{white-space:pre-wrap;overflow-wrap:anywhere}","course.json":JSON.stringify({schemaVersion:1,moduleId:course.moduleId,publicationAllowed:false,reviewStatus:"pending",reviewRequired:true,officialAlignmentVerified:false,officialResult:false,source:course.source??null,pathway:course.pathway??null,trainingOnly:course.trainingOnly??true,lessons},null,2)}};
}

