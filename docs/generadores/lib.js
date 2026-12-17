const D = require('docx');
const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,BorderStyle,
       AlignmentType,Header,Footer,PageNumber,VerticalAlign,ShadingType,TabStopType} = D;

const C = { navy:"1A2B4A", navyD:"111D33", gold:"C8A165", goldD:"8A6A30", goldPale:"F6EFE2",
            tx:"1A1A2E", tx2:"5A5F72", tx3:"9097A8", bdr:"E4E1D9", bdr2:"D0CCBF", srf2:"FAFAF8",
            ok:"1F6B42", okBg:"E8F5EE", wa:"B06A10", waBg:"FEF3E2", ng:"A0282A", ngBg:"FBEAEA",
            in:"1C5EA0", inBg:"EBF1FA" };
const FD = "Georgia", FB = "Calibri", FM = "Consolas";
const W = 9600;                       // ancho útil en dxa
const NONE = {style:BorderStyle.NONE,size:0,color:"FFFFFF"};
const noBorders = {top:NONE,bottom:NONE,left:NONE,right:NONE,insideHorizontal:NONE,insideVertical:NONE};
const line = (c,s)=>({style:BorderStyle.SINGLE,size:s||4,color:c});

// ── párrafos ──────────────────────────────────────────────────────────────
const p = (text,o={}) => new Paragraph({
  spacing:{after:o.after!==undefined?o.after:120, before:o.before||0, line:o.line||276},
  alignment:o.align, indent:o.indent, border:o.border,
  children: (Array.isArray(text)?text:[text]).map(t=>
    typeof t==="string" ? new TextRun({text:t,font:o.font||FB,size:o.size||20,color:o.color||C.tx,
                                       bold:o.bold,italics:o.italics}) : t)
});
const run = (t,o={}) => new TextRun({text:t,font:o.font||FB,size:o.size||20,
  color:o.color||C.tx,bold:o.bold,italics:o.italics});
const code = t => new TextRun({text:t,font:FM,size:18,color:C.navy});

const h1 = (n,t) => new Paragraph({
  spacing:{before:420,after:200},
  keepNext:true,
  border:{bottom:{style:BorderStyle.SINGLE,size:10,color:C.gold,space:10}},
  children:[ new TextRun({text:n?n+".  ":"",font:FD,size:34,bold:true,color:C.gold}),
             new TextRun({text:t,font:FD,size:34,bold:true,color:C.navy}) ]
});
const h2 = t => new Paragraph({keepNext:true,spacing:{before:300,after:120},
  children:[new TextRun({text:t,font:FD,size:26,bold:true,color:C.navy})]});
const h3 = t => new Paragraph({keepNext:true,spacing:{before:220,after:90},
  children:[new TextRun({text:t,font:FB,size:20,bold:true,color:C.goldD})]});

const bullet = (text,lvl) => new Paragraph({
  numbering:{reference:"bul",level:lvl||0}, spacing:{after:70,line:270},
  children:(Array.isArray(text)?text:[text]).map(t=>typeof t==="string"?run(t):t)
});

// ── tablas ────────────────────────────────────────────────────────────────
function cell(content,o={}){
  const kids = Array.isArray(content)?content:[content];
  return new TableCell({
    width:{size:o.w||1000,type:WidthType.DXA},
    columnSpan:o.span, verticalAlign:VerticalAlign.CENTER,
    shading:o.bg?{type:ShadingType.CLEAR,fill:o.bg,color:"auto"}:undefined,
    margins:{top:70,bottom:70,left:110,right:110},
    borders:o.borders,
    children:kids.map(k=> k instanceof Paragraph ? k : new Paragraph({
      spacing:{after:0,line:250}, alignment:o.align,
      children:(Array.isArray(k)?k:[k]).map(t=>typeof t==="string"
        ? run(t,{size:o.size||18,bold:o.bold,color:o.color||C.tx}) : t)
    }))
  });
}
function tbl(headers,rows,widths,o={}){
  const trs = [];
  if(headers && !o.noHead){
    trs.push(new TableRow({tableHeader:true,cantSplit:true,
      children:headers.map((hd,i)=>cell(hd,{w:widths[i],bg:o.headBg||C.navy,
        size:16,bold:true,color:"FFFFFF"}))}));
  }
  rows.forEach(r=>{
    trs.push(new TableRow({cantSplit:true,
      children:r.map((c,i)=> (c&&c.__cell) ? cell(c.v,Object.assign({w:widths[i]},c.o))
                                           : cell(c,{w:widths[i],size:o.size||18}))}));
  });
  return new Table({
    width:{size:widths.reduce((a,b)=>a+b,0),type:WidthType.DXA},
    layout:"fixed",
    borders: o.noBorders ? noBorders : {
      top:line(C.bdr),bottom:line(C.bdr),left:line(C.bdr),right:line(C.bdr),
      insideHorizontal:line(C.bdr),insideVertical:line(C.bdr)},
    rows:trs
  });
}
const cl = (v,o)=>({__cell:true,v,o:o||{}});

// callout
function note(title,lines,tone){
  const t = tone||"gold";
  const col = {gold:C.goldD, ok:C.ok, wa:C.wa, ng:C.ng, in:C.in}[t];
  const bg  = {gold:C.goldPale, ok:C.okBg, wa:C.waBg, ng:C.ngBg, in:C.inBg}[t];
  const kids = [];
  if(title) kids.push(new Paragraph({spacing:{after:lines&&lines.length?70:0,line:250},
    children:[new TextRun({text:title,font:FB,size:18,bold:true,color:col})]}));
  (lines||[]).forEach((l,i)=>kids.push(new Paragraph({spacing:{after:i===lines.length-1?0:60,line:260},
    children:(Array.isArray(l)?l:[l]).map(x=>typeof x==="string"?run(x,{size:18,color:C.tx}):x)})));
  return new Table({
    width:{size:W,type:WidthType.DXA}, layout:"fixed",
    borders:{top:NONE,bottom:NONE,right:NONE,insideHorizontal:NONE,insideVertical:NONE,
             left:{style:BorderStyle.SINGLE,size:18,color:col}},
    rows:[new TableRow({cantSplit:true,children:[new TableCell({
      width:{size:W,type:WidthType.DXA},
      shading:{type:ShadingType.CLEAR,fill:bg,color:"auto"},
      margins:{top:130,bottom:130,left:170,right:150},
      children:kids })]})]
  });
}
const sp = (n)=> new Paragraph({spacing:{after:n||140},children:[new TextRun({text:"",size:4})]});

// ── documento ─────────────────────────────────────────────────────────────
function buildDoc(opts){
  return new Document({
    creator:"SIKNO · SCOPE", title:opts.title, description:opts.subtitle||"",
    styles:{default:{document:{run:{font:FB,size:20,color:C.tx}}}},
    numbering:{config:[{reference:"bul",levels:[
      {level:0,format:"bullet",text:"▪",alignment:AlignmentType.LEFT,
       style:{paragraph:{indent:{left:340,hanging:200}},run:{color:C.gold,size:18}}},
      {level:1,format:"bullet",text:"–",alignment:AlignmentType.LEFT,
       style:{paragraph:{indent:{left:680,hanging:200}},run:{color:C.bdr2,size:18}}}
    ]}]},
    sections:[{
      properties:{
        page:{size:{width:11906,height:16838},margin:{top:1134,right:1134,bottom:1134,left:1134}},
        titlePage:true
      },
      headers:{
        first:new Header({children:[new Paragraph({children:[]})]}),
        default:new Header({children:[new Paragraph({
          spacing:{after:0},
          border:{bottom:{style:BorderStyle.SINGLE,size:4,color:C.bdr,space:6}},
          tabStops:[{type:TabStopType.RIGHT,position:W}],
          children:[ new TextRun({text:opts.runHead,font:FB,size:15,color:C.tx3}),
                     new TextRun({text:"\t"+opts.runHeadR,font:FB,size:15,color:C.tx3}) ]})]})
      },
      footers:{
        first:new Footer({children:[new Paragraph({children:[]})]}),
        default:new Footer({children:[new Paragraph({
          alignment:AlignmentType.CENTER, spacing:{before:120},
          children:[new TextRun({children:[PageNumber.CURRENT],font:FB,size:16,color:C.tx3})]})]})
      },
      children:opts.children
    }]
  });
}
module.exports = {D,C,FD,FB,FM,W,p,run,code,h1,h2,h3,bullet,tbl,cl,cell,note,sp,buildDoc,
                  Packer,Paragraph:D.Paragraph,TextRun:D.TextRun,PageBreak:D.PageBreak,
                  AlignmentType:D.AlignmentType,BorderStyle:D.BorderStyle,
                  WidthType:D.WidthType,Table:D.Table,TableRow:D.TableRow,TableCell:D.TableCell,
                  ShadingType:D.ShadingType,noBorders};
