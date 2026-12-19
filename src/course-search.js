const normalize=value=>String(value??"").normalize("NFKC").toLocaleLowerCase("en").replace(/[^\p{L}\p{N}]+/gu," ").trim();
export function searchCourseLessons(course,query,{limit=20}={}){
 if(!Array.isArray(course?.lessons)||!Number.isInteger(limit)||limit<1||limit>100||typeof query!=="string"||query.length>500)throw Error("Invalid lesson search");
 const terms=[...new Set(normalize(query).split(" ").filter(Boolean))];if(!terms.length)return [];
 return course.lessons.map((lesson,index)=>{const title=normalize(lesson.title),body=normalize(lesson.content),score=terms.reduce((n,t)=>n+(title.includes(t)?5:body.includes(t)?1:0),0);return {lessonId:lesson.id,title:lesson.title,score,index};}).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,limit).map(({index,...r})=>r);
}
