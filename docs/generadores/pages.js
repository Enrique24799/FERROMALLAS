const {execFileSync}=require("child_process"); const fs=require("fs");
const docx=process.argv[2], mapFile=process.argv[3], out=process.argv[4];
const tmp="/tmp/claude-0/s/214969310362/scratchpad/doc/_pg";
fs.rmSync(tmp,{recursive:true,force:true}); fs.mkdirSync(tmp,{recursive:true});
execFileSync("soffice",["--headless","--convert-to","pdf","--outdir",tmp,docx],{stdio:"ignore"});
const pdf=tmp+"/"+docx.split("/").pop().replace(/\.docx$/,".pdf");
const txt=execFileSync("pdftotext",["-layout",pdf,"-"],{encoding:"utf8",maxBuffer:1<<26});
const pages=txt.split("\f");
const map=JSON.parse(fs.readFileSync(mapFile,"utf8"));
const norm=s=>s.replace(/\s+/g," ").trim();
const res={};
for(const [k,needle] of Object.entries(map)){
  let found=null;
  for(let i=2;i<pages.length;i++){ if(norm(pages[i]).includes(norm(needle))){ found=i+1; break; } }
  res[k]=found||"—";
  if(!found) console.error("NO ENCONTRADO:",k,needle);
}
fs.writeFileSync(out,JSON.stringify(res,null,1));
console.log("páginas totales:",pages.filter(p=>p.trim()).length);
console.log(JSON.stringify(res));
