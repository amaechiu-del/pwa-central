import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createLocalCurriculumExtractors} from "../src/local-curriculum-extractors.mjs";
import {extractVerifiedSnapshot} from "../src/document-snapshot-routing.js";
import {routeDocument} from "../src/document-intelligence-router.js";

const word="application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const sheet="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const python=spawnSync("python3",["--version"]).status===0;
const pyTest=(name,fn)=>test(name,{skip:python?false:"Python 3 unavailable"},fn);
const zip=files=>{
  const r=spawnSync("python3",["-c","import sys,json,io,zipfile\nb=io.BytesIO()\nwith zipfile.ZipFile(b,'w',zipfile.ZIP_DEFLATED) as z:\n for n,v in json.load(sys.stdin).items(): z.writestr(n,v)\nsys.stdout.buffer.write(b.getvalue())"],{input:JSON.stringify(files)});
  assert.equal(r.status,0);
  return new Uint8Array(r.stdout);
};
const types={"[Content_Types].xml":"<Types/>"};
const doc="<w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body><w:p><w:r><w:t>Fractions</w:t></w:r></w:p></w:body></w:document>";
const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const options=createLocalCurriculumExtractors();
pyTest("extracts actual DOCX while retaining hash and draft-only provenance",async()=>{
  const bytes=zip({...types,"word/document.xml":doc});
  const hash=createHash("sha256").update(bytes).digest("hex");
  const r=await extractVerifiedSnapshot({bytes,metadata:{sha256:hash,sourceId:"math",mediaType:word,byteLength:bytes.length}},options);
  assert.equal(r.content,"Fractions");assert.equal(r.sourceSha256,hash);assert.equal(r.source.sha256,hash);
  assert.equal(r.authorityVerified,false);assert.equal(r.publicationAllowed,false);
});
pyTest("extracts real XLSX shared strings and omits formulas",async()=>{
  const bytes=zip({...types,"xl/workbook.xml":'<workbook xmlns="'+ns+'"/>',
    "xl/sharedStrings.xml":'<sst xmlns="'+ns+'"><si><t>Fractions</t></si></sst>',
    "xl/worksheets/sheet1.xml":'<worksheet xmlns="'+ns+'"><sheetData><row><c t="s"><v>0</v></c><c><f>1+1</f><v>2</v></c></row></sheetData></worksheet>'});
  const r=await routeDocument(bytes,{mediaType:sheet,...options});
  assert.equal(r.content,"Fractions\t[formula omitted]");
});
pyTest("inert HTML strips hidden and executable elements",async()=>{
  const bytes=new TextEncoder().encode("<head>Metadata</head><p>Fractions</p><script>bad()</script><div hidden>Hidden</div><p>Practice</p>");
  const r=await routeDocument(bytes,{mediaType:"text/html",...options});
  assert.equal(r.content,"Fractions Practice");
});
pyTest("rejects archive traversal, macros, XML entities and extraction expansion",async()=>{
  for(const files of [
    {...types,"word/document.xml":doc,"../bad":"x"},
    {...types,"word/document.xml":doc,"word/vbaProject.bin":"bad"},
    {...types,"word/document.xml":'<!DOCTYPE x [<!ENTITY d "bad">]>'+doc},
    {...types,"word/document.xml":doc,"large":"x".repeat(20_000_001)}
  ])await assert.rejects(routeDocument(zip(files),{mediaType:word,...options}));
});
function samplePdf(){
  const objects=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  const stream="BT /F1 18 Tf 40 100 Td (Fractions) Tj ET";
  objects.push("<< /Length "+stream.length+" >>\nstream\n"+stream+"\nendstream");
  let result="%PDF-1.4\n";const offsets=[0];
  for(let i=0;i<objects.length;i++){offsets.push(result.length);result+=(i+1)+" 0 obj\n"+objects[i]+"\nendobj\n";}
  const xref=result.length;
  result+="xref\n0 6\n0000000000 65535 f \n"+offsets.slice(1).map(x=>String(x).padStart(10,"0")+" 00000 n \n").join("")+
    "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
  return new TextEncoder().encode(result);
}
const pdf=spawnSync("pdftotext",["-v"]).status===0;
test("extracts actual text PDF with opt-in native parser",{skip:pdf?false:"Optional pdftotext unavailable"},async()=>{
  const r=await routeDocument(samplePdf(),{mediaType:"application/pdf",...createLocalCurriculumExtractors({pdfToText:"pdftotext"})});
  assert.equal(r.content.trim(),"Fractions");
});
