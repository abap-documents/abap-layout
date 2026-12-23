import {Document,Packer,Paragraph,Table,TableRow,TableCell,TextRun,ImageRun} from 'docx';
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export async function render(blocks,{color='165950',serif=false,logo}={}){
 if(!blocks.length||!/^([a-f0-9]{6})$/i.test(color))throw Error('Invalid layout');
 const pdf=await PDFDocument.create(), font=await pdf.embedFont(serif?StandardFonts.TimesRoman:StandardFonts.Helvetica);
 const ink=rgb(...color.match(/../g).map(s=>parseInt(s,16)/255));
 let page,y,rows,cols;
 const children=[],html=['<!doctype html><html lang="en"><meta charset="utf-8"><title>Document</title><style>body{max-width:48rem;margin:3rem auto;font-family:'+(serif?'serif':'sans-serif')+'}h1,th{color:#'+color+'}table{width:100%;border-collapse:collapse}td,th{padding:.5rem;text-align:left;border-bottom:1px solid #ccc}</style>'];
 function start(){page=pdf.addPage([595,842]);y=790}
 start();
 if(logo){
  const png=await pdf.embedPng(logo),size=png.scaleToFit(100,48);
  page.drawImage(png,{x:40,y:y-size.height,...size});y-=60;
  children.push(new Paragraph({children:[new ImageRun({type:'png',data:logo,transformation:size})]}));
  html.push('<img alt="Logo" width="100" src="data:image/png;base64,'+btoa(Array.from(logo,b=>String.fromCharCode(b)).join(''))+'">');
 }
 function end(){if(rows){children.push(new Table({rows}));html.push('</table>');rows=null}}
 for(const {kind,content,cells,page_break} of blocks){
  const header=kind==='header',title=kind==='heading',table=header||kind==='row';
  if(kind!=='row')end();
  if(header){rows=[];cols=cells.length;html.push('<table>')}
  if(table?(!rows||!cols||cols>8||cols!==cells.length):(!content||(!title&&kind!=='paragraph')))throw Error('Invalid block');
  const data=table?cells:[content],size=title?18:10,width=510/data.length;
  const lines=data.map(s=>{
   let line='',result=[];
   for(const c of s){
    if(c==='\n'||font.widthOfTextAtSize(line+c,size)>width-9){result.push(line);line=''}
    if(c!=='\n')line+=c;
   }
   return [...result,line];
  });
  const height=Math.max(...lines.map(a=>a.length))*(size+4)+12;
  if(height>734)throw Error('Split long blocks');
  if(page_break||y-height<40)start();
  if(page_break){children.push(new Paragraph({pageBreakBefore:true}));html.push('<div style="break-before:page"></div>')}
  lines.forEach((col,i)=>col.forEach((text,j)=>page.drawText(text,{x:42+i*width,y:y-size-j*(size+4),size,font,color:title||header?ink:rgb(.1,.1,.1)})));
  y-=height;
  const para=text=>new Paragraph({heading:title?'Heading1':undefined,children:[new TextRun({text,font:serif?'Times New Roman':'Arial',bold:header||title,color:header||title?color:'222222',size:size*2})]});
  const tag=title?'h1':header?'th':table?'td':'p';
  html.push((table?'<tr>':'')+data.map(s=>'<'+tag+'>'+escape(s)+'</'+tag+'>').join('')+(table?'</tr>':''));
  if(table){
   page.drawLine({start:{x:40,y:y+5},end:{x:552,y:y+5},thickness:.5,color:ink});
   rows.push(new TableRow({tableHeader:header,children:data.map(s=>new TableCell({children:[para(s)]}))}));
  }else children.push(para(content));
 }
 end();
 return {pdf:await pdf.save(),docx:new Uint8Array(await Packer.toArrayBuffer(new Document({sections:[{children}]}))),html:new TextEncoder().encode(html.join('')+'</html>')};
}
