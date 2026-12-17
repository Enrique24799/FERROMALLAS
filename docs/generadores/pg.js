const {execFileSync}=require("child_process"); const fs=require("fs");
const docx=process.argv[2]; const tmp=__dirname+"/_pg";
fs.rmSync(tmp,{recursive:true,force:true}); fs.mkdirSync(tmp,{recursive:true});
execFileSync("soffice",["--headless","--convert-to","pdf","--outdir",tmp,docx],{stdio:"ignore"});
const pdf=tmp+"/"+docx.split("/").pop().replace(/\.docx$/,".pdf");
const pages=execFileSync("pdftotext",["-layout",pdf,"-"],{encoding:"utf8",maxBuffer:1<<26}).split("\f");
const idx=[["1","Qué es SCOPE y para qué sirve"],["2","Vocabulario básico"],
 ["3","Lo que produce el motor: las seis tablas de resultado"],["4","Cómo decide el motor el orden de la cola"],
 ["5","Pantalla por pantalla"],["5.1","Dashboard General"],["5.2","Maestro de Secciones"],
 ["5.3","Calendario de Secciones"],["5.4","Rutas de Artículo"],["5.5","Buffer Subcontratas"],
 ["5.6","Gestión de Prioridades"],["5.7","Carga por Secciones"],["5.8","Plan de Operaciones"],
 ["5.9","Atraso de Pedidos"],["5.10","Gestión de Alertas"],["5.11","CTP Comercial"],
 ["6","Catálogo de indicadores"],["7","Matices de cálculo que conviene conocer"],
 ["8","Lo que la pantalla pide y el motor todavía no calcula"],["9","Preguntas frecuentes"],
 ["10","Dudas a validar con negocio"]];
const norm=s=>s.replace(/\s+/g," ").trim();
const out={}; let miss=[];
for(const [k,t] of idx){
  const needle=norm(k+(k.includes(".")?" ":". ")+t);
  let f=null;
  for(let i=2;i<pages.length;i++){ if(norm(pages[i]).includes(needle)){ f=i+1; break; } }
  if(f) out[k]=f; else miss.push(k+" · "+needle);
}
fs.writeFileSync(__dirname+"/pages.json",JSON.stringify(out,null,1));
console.log("total páginas:",pages.filter(p=>p.trim()).length);
console.log(JSON.stringify(out));
if(miss.length) console.error("NO ENCONTRADOS:\n  "+miss.join("\n  "));
