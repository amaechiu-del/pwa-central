export function parseCurriculumCsv(bytes,{maxCharacters=1000000,maxRows=10000,maxColumns=100}={}){
 const s=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
 if(s.length>maxCharacters||s.includes("\0"))throw Error("Invalid CSV size or content");
 const rows=[];let row=[],field="",quoted=false,closed=false;
 function push(){row.push(field);field="";closed=false;if(row.length>maxColumns)throw Error("Column limit");}
 function end(){push();rows.push(row);row=[];if(rows.length>maxRows)throw Error("Row limit");}
 for(let i=0;i<s.length;i++){const c=s[i];if(quoted){if(c==='"'){if(s[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
 if(c===","){push();continue;}if(c==="\r"||c==="\n"){if(c==="\r"&&s[i+1]==="\n")i++;end();continue;}
 if(closed)throw Error("Unexpected text after quote");
 if(c==='"'){if(field)throw Error("Unexpected quote");quoted=true;}else field+=c;
 }
 if(quoted)throw Error("Unclosed quote");if(row.length||field||closed)end();
 if(rows.some(r=>r.length!==rows[0].length))throw Error("Inconsistent columns");
 return rows;
}
