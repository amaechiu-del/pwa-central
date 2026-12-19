// Original, deterministic introductory fraction content; not an official NERDC
// curriculum or examination. Scope deliberately limited to English JSS1 math.
const gcd=(a,b)=>{while(b){[a,b]=[b,a%b];}return Math.abs(a);};
const fraction=(n,d=1)=>{
 if(d===0)throw Error("Zero denominator");
 if(d<0){n=-n;d=-d;}
 const g=gcd(n,d)||1;n/=g;d/=g;
 return d===1?String(n):n+"/"+d;
};
const raw=(n,d)=>n+"/"+d;
function choice(correct,distractors,index){
 const options=[...new Set(distractors.filter(x=>x!==correct))].slice(0,3);
 for(let n=0;options.length<3;n++){
   const extra=String(n);
   if(extra!==correct&&!options.includes(extra))options.push(extra);
 }
 options.splice(index%4,0,correct);
 return {options,correctIndex:index%4};
}
function question(topicId,artifactId,kind,i){
 const offset={lesson:0,practiceQuestions:13,mockExam:26}[kind];
 const n=Math.floor(i/8)+offset,a=n%5+1,b=a+2+Math.floor(n/5),c=a+1,d=b+1;
 const x=raw(a,b),y=raw(c,d);
 let prompt,correct,wrong,explanation;
 switch(i%8){
 case 0:
  prompt="Reduce "+raw(2*a,2*b)+" to its simplest form.";
  correct=fraction(a,b);wrong=[fraction(2*a,b),fraction(a,2*b),fraction(b,a)];
  explanation="Divide both numerator and denominator by their greatest common divisor. "+raw(2*a,2*b)+" = "+correct+".";
  break;
 case 1:
  prompt="Complete the equivalent fraction: "+x+" = □/"+(3*b)+". What is the missing numerator?";
  correct=String(3*a);wrong=[String(2*a),String(a+3),String(3*b)];
  explanation="The denominator is multiplied by 3, so multiply the numerator by 3: "+a+" × 3 = "+correct+".";
  break;
 case 2:{
  const left=n%2===0?x:y,right=n%2===0?y:x;
  prompt="Which fraction is greater: "+left+" or "+right+"?";
  correct=y;wrong=[x,"They are equal","They cannot be compared"];
  explanation="Compare cross-products: "+a+" × "+d+" = "+(a*d)+" and "+c+" × "+b+" = "+(c*b)+". Therefore "+y+" is greater than "+x+".";
  break;
 }
 case 3:
  prompt="Calculate "+x+" + "+y+". Give the simplest answer.";
  correct=fraction(a*d+c*b,b*d);wrong=[fraction(a+c,b+d),fraction(a+c,b*d),fraction(a*d+c*b,b+d)];
  explanation="Use the common denominator "+b*d+": "+a*d+"/"+b*d+" + "+c*b+"/"+b*d+" = "+correct+".";
  break;
 case 4:
  prompt="Calculate "+y+" − "+x+". Give the simplest answer.";
  correct=fraction(c*b-a*d,b*d);wrong=[fraction(c-a,d-b),fraction(c*b+a*d,b*d),fraction(a*d-c*b,b*d)];
  explanation="Rewrite with a common denominator of "+b*d+", subtract the numerators and simplify to "+correct+".";
  break;
 case 5:
  prompt="Calculate "+x+" × "+y+". Give the simplest answer.";
  correct=fraction(a*c,b*d);wrong=[fraction(a+c,b+d),fraction(a*d,b*c),fraction(a*c,b+d)];
  explanation="Multiply numerators and denominators, then simplify: "+raw(a*c,b*d)+" = "+correct+".";
  break;
 case 6:
  prompt="Calculate "+x+" ÷ "+y+". Give the simplest answer.";
  correct=fraction(a*d,b*c);wrong=[fraction(a*c,b*d),fraction(b*c,a*d),fraction(a+c,b+d)];
  explanation="Multiply the first fraction by the reciprocal of the second: "+x+" × "+raw(d,c)+" = "+correct+".";
  break;
 default:{
  const total=b*4;
  prompt="A learner has "+total+" exercise books and gives away "+x+" of them. How many books are given away?";
  correct=String(4*a);wrong=[String(total-4*a),String(a),String(4*b)];
  explanation="Divide "+total+" by "+b+" to get 4 books per equal part, then multiply by "+a+": "+correct+" books.";
 }
 }
 return {id:artifactId+"-q"+(i+1),topicId,prompt,...choice(correct,wrong,i),explanation,origin:"original",officialExamMaterial:false};
}
const objectives=[
 "Identify the numerator and denominator and distinguish proper, improper and mixed fractions.",
 "Represent equivalent fractions and reduce fractions to simplest form.",
 "Compare fractions using equivalent denominators or cross-products.",
 "Add, subtract, multiply and divide fractions and simplify answers.",
 "Solve everyday problems involving a fraction of a whole quantity."
];
const explanation=[
 "A fraction describes equal parts of a whole or a quantity. In 3/5, 3 is the numerator (selected parts) and 5 is the denominator (equal parts in the whole). A denominator cannot be zero. A proper fraction is less than one; an improper fraction is at least one. A mixed number combines a whole number with a proper fraction. For example, 7/4 = 1 3/4.",
 "Equivalent fractions have the same value. Multiply or divide both numerator and denominator by the same nonzero number. To simplify, divide both by their greatest common divisor. For example, 6/8 = 3/4.",
 "To compare fractions with positive denominators, use a common denominator or compare cross-products. For 2/3 and 3/5, 2 × 5 = 10 and 3 × 3 = 9, so 2/3 is greater.",
 "To add or subtract, first express fractions with a common denominator, then add or subtract the numerators. Keep the common denominator and simplify. To multiply, multiply the numerators and denominators. To divide by a nonzero fraction, multiply by its reciprocal.",
 "To find a fraction of a quantity, divide the quantity by the denominator and multiply by the numerator. Where a fraction represents a portion of a group of objects, check whether the answer makes sense as a whole number.",
 "Common mistakes: changing just one part of a fraction does not preserve its value; denominators are not added when adding fractions; and dividing by zero is undefined. Check an answer by estimating its size before and after calculation."
].join("\n\n");
const workedExamples=[
 {problem:"Convert 11/4 to a mixed number.",solution:"2 3/4",explanation:"11 divided by 4 gives 2 remainder 3. Keep the denominator 4."},
 {problem:"Simplify 18/24.",solution:"3/4",explanation:"Divide 18 and 24 by their greatest common divisor, 6."},
 {problem:"Find 1/3 + 1/4.",solution:"7/12",explanation:"Rewrite as 4/12 + 3/12, then add the numerators."},
 {problem:"Find 5/6 − 1/3.",solution:"1/2",explanation:"Subtract 2/6 from 5/6 to get 3/6, then simplify."},
 {problem:"Find 2/3 × 3/5 and 2/3 ÷ 3/5.",solution:"2/5 and 10/9",explanation:"Multiply directly for the first expression. Multiply 2/3 by 5/3 for the second."},
 {problem:"Find 3/8 of 40 exercise books.",solution:"15 books",explanation:"40 ÷ 8 = 5 and 5 × 3 = 15."}
];
const visualAids=[
 {title:"Equivalent fraction bars",prompt:"Draw two equal-length rectangular bars divided into 2 and 4 equal parts. Shade 1 of 2 and 2 of 4. Label both.",altText:"One half and two quarters occupy the same length."},
 {title:"Comparing fractions on a number line",prompt:"Mark 0, 1/3, 1/2, 2/3 and 1 at their correct proportional positions on one number line.",altText:"One third, one half and two thirds appear in ascending order."},
 {title:"Fraction of a quantity",prompt:"Draw 12 identical counters arranged in four groups of 3. Highlight three groups to show 3/4 of 12.",altText:"Nine of twelve counters are highlighted."}
];
const exercises=[
 {prompt:"Draw 2/3 of a rectangle and an equivalent fraction with denominator 6.",answer:"4/6",explanation:"Divide each third into two equal pieces; the same area covers four sixths."},
 {prompt:"Order 1/2, 3/4 and 2/3 from smallest to largest.",answer:"1/2, 2/3, 3/4",explanation:"Use twelfths: 6/12, 8/12 and 9/12."},
 {prompt:"A class has 36 learners; 2/3 completed their work. How many completed it?",answer:"24 learners",explanation:"36 ÷ 3 = 12; 12 × 2 = 24."}
];
export function generateJss1FractionsDraft(request,{signal}={}){
 signal?.throwIfAborted();
 const i=request?.input;
 if(i?.authorityId!=="NERDC"||i.subject!=="Mathematics"||i.qualification!=="JSS1"||i.language!=="en"||
   !["lesson","practiceQuestions","mockExam"].includes(i.kind)||
   i.topics?.length!==1||i.topics[0].title!=="Fractions"||!Number.isInteger(i.questionCount)||
   i.questionCount<1||i.questionCount>100)throw Error("Local fractions generator: unsupported scope");
 const questions=Array.from({length:i.questionCount},(_,n)=>question(i.topics[0].id,i.artifactId,i.kind,n));
 return {requestId:request.requestId,title:i.kind==="lesson"?"Fractions":i.kind==="mockExam"?
   "Fractions — practice mock examination":"Fractions — original practice questions",
   origin:"original",officialExamMaterial:false,officialRequirements:null,publicationAllowed:false,questions,
   ...(i.kind==="lesson"?structuredClone({objectives,explanation,workedExamples,visualAids,exercises}):{})};
}
