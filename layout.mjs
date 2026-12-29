import fontkit from '@pdf-lib/fontkit';
async function loadFont(name){
 const url=new URL('fonts/'+name+'.ttf',import.meta.url);
 if(url.protocol==='file:'&&typeof window==='undefined'){
  const moduleName='node:fs/promises';
  return (await import(moduleName)).readFile(url);
 }
 const response=await fetch(url);
 if(!response.ok)throw Error('Missing local font '+name);
 return response.arrayBuffer();
}
import {Document,Packer,Paragraph,Table,TableRow,TableCell,TextRun,ImageRun} from 'docx';
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export async function render(blocks,{color='165950',serif=false,logo}={}){
 if(!Array.isArray(blocks)||!blocks.length||typeof color!=='string'||!/^[a-f0-9]{6}$/i.test(color))throw Error('Invalid layout');
 // Line breaks of Windows become \n and a tab a blank: no font has a glyph for them.
 const clean=s=>typeof s==='string'?s.replace(/\r\n?/g,'\n').replaceAll('\t',' '):s;
 // A block that is no object, and a table row without a list of cells, are refused like any other wrong block.
 if(blocks.some(b=>!b||typeof b!=='object'||(['header','row'].includes(b.kind)&&!Array.isArray(b.cells))))throw Error('Invalid block');
 blocks=blocks.map(b=>({...b,content:clean(b.content),cells:Array.isArray(b.cells)?b.cells.map(clean):b.cells}));
 const pdf=await PDFDocument.create(), font=await pdf.embedFont(serif?StandardFonts.TimesRoman:StandardFonts.Helvetica);
 // Headings and header cells are bold, as in Word and in the HTML; the fallback fonts have no bold.
 const strong=await pdf.embedFont(serif?StandardFonts.TimesRomanBold:StandardFonts.HelveticaBold);
 const fonts=[font],chars=[new Set(font.getCharacterSet())];
 const letters=new Set(blocks.flatMap(b=>[...(b.cells||[]),b.content||'']).join('').replaceAll('\n',''));
 const index=c=>chars.findIndex(set=>set.has(c.codePointAt(0)));
 for(const name of ['notosans','notosansjp']){
  if([...letters].every(c=>index(c)>=0))break;
  pdf.registerFontkit(fontkit);
  const extra=await pdf.embedFont(await loadFont(name),{subset:true});
  fonts.push(extra);chars.push(new Set(extra.getCharacterSet()));
 }
 // A control character is refused even where a font has a glyph for it: Word does not open a file that holds one.
 const control=c=>c<' ';
 const missing=[...letters].filter(c=>control(c)||index(c)<0);
 if(missing.length)throw Error('Missing glyphs: '+missing.slice(0,8).map(c=>control(c)?'U+'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0'):c).join(''));
 function runs(text,bold){
  const parts=[];
  for(const c of text){
   const i=index(c),f=bold&&!i?strong:fonts[i];
   if(parts.at(-1)?.font!==f)parts.push({font:f,text:''});
   parts.at(-1).text+=c;
  }
  return parts;
 }
 const widthAt=(text,size,bold)=>runs(text,bold).reduce((w,r)=>w+r.font.widthOfTextAtSize(r.text,size),0);
 // A line ends at the last blank that fits; a word wider than the column is cut.
 const wrap=(data,size,bold)=>data.map(s=>{
  const width=510/data.length;
  let line='',result=[];
  for(const c of s){
   if(c==='\n'){result.push(line);line='';continue}
   if(widthAt(line+c,size,bold)>width-9){
    const blank=c===' '?line.length:line.lastIndexOf(' ');
    result.push(blank>0?line.slice(0,blank):line);
    line=blank>0?line.slice(blank+1):'';
    if(c===' ')continue;
    if(widthAt(line+c,size,bold)>width-9){result.push(line);line=''}
   }
   line+=c;
  }
  return [...result,line];
 });
 const heightOf=(lines,size)=>Math.max(...lines.map(a=>a.length))*(size+4)+12;
 const ink=rgb(...color.match(/../g).map(s=>parseInt(s,16)/255));
 let page,y,rows,cols,head;
 const children=[],html=['<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Document</title><style>body{max-width:48rem;margin:3rem auto;padding:0 1rem;font-family:'+(serif?'serif':'sans-serif')+';overflow-wrap:anywhere}h1{break-after:avoid}h1,th{color:#'+color+'}table{width:100%;table-layout:fixed;border-collapse:collapse}tr{break-inside:avoid}td,th{padding:.5rem;text-align:left;vertical-align:top;border-bottom:1px solid #ccc}</style>'];
 function start(){page=pdf.addPage([595,842]);y=790}
 start();
 if(logo){
  const png=await pdf.embedPng(logo),size=png.scaleToFit(100,48);
  page.drawImage(png,{x:40,y:y-size.height,...size});y-=60;
  children.push(new Paragraph({children:[new ImageRun({type:'png',data:logo,transformation:size})]}));
  html.push('<img alt="Logo" width="'+Math.round(size.width)+'" height="'+Math.round(size.height)+'" src="data:image/png;base64,'+btoa(Array.from(logo,b=>String.fromCharCode(b)).join(''))+'">');
 }
 function end(){if(rows){children.push(new Table({rows}));html.push('</tbody></table>');rows=null}}
 // Draw the lines of a block and, in a table, the rule below it.
 function draw(lines,size,tint,table,bold){
  lines.forEach((col,i)=>col.forEach((text,j)=>{
   let x=42+i*510/lines.length;
   for(const run of runs(text,bold)){
    page.drawText(run.text,{x,y:y-size-j*(size+4),size,font:run.font,color:tint});
    x+=run.font.widthOfTextAtSize(run.text,size);
   }
  }));
  y-=heightOf(lines,size);
  if(table)page.drawLine({start:{x:40,y:y+5},end:{x:552,y:y+5},thickness:.5,color:ink});
 }
 for(const [number,{kind,content,cells,page_break:wanted}] of blocks.entries()){
  const header=kind==='header',title=kind==='heading',table=header||kind==='row';
  if(kind!=='row')end();
  if(header){
   // Word joins two tables with nothing between them into one.
   if(!wanted&&['header','row'].includes(blocks[number-1]?.kind))children.push(new Paragraph({}));
   rows=[];cols=cells.length;
  }
  if(table?(!rows||!cols||cols>8||cols!==cells.length):(!content||(!title&&kind!=='paragraph')))throw Error('Invalid block');
  const data=table?cells:[content],size=title?18:10;
  if(data.some(s=>typeof s!=='string'))throw Error('Invalid block');
  const bold=title||header,lines=wrap(data,size,bold);
  const height=heightOf(lines,size);
  if(height>734)throw Error('Split long blocks');
  if(wanted&&kind==='row')throw Error('Start a new table at a page break');
  // Nothing is on the first page yet: a break here would leave it empty.
  const page_break=wanted&&(children.length>0||html.length>1);
  // A header needs room for its first row as well, a heading for what it stands above,
  // and a table that runs over a page repeats its header.
  // A row that fills a page on its own is drawn without one.
  let room=height;
  for(let i=number;['heading','header'].includes(blocks[i].kind)&&blocks[i+1]&&!blocks[i+1].page_break;i++){
   const next=blocks[i+1],texts=next.cells||[next.content];
   if((blocks[i].kind==='header'&&next.kind!=='row')||!texts.length||!texts.every(s=>typeof s==='string'))break;
   const more=heightOf(wrap(texts,next.kind==='heading'?18:10,next.kind==='heading'),next.kind==='heading'?18:10);
   if(room+more>750)break;
   room+=more;
  }
  if(page_break||y-room<40){
   start();
   if(kind==='row'&&heightOf(head,10)+height<=750)draw(head,10,ink,true,true);
  }
  if(header)head=lines;
  // The text itself starts the page in Word; a table needs a paragraph in front of it that does.
  if(page_break){if(table)children.push(new Paragraph({pageBreakBefore:true}));html.push('<div style="break-before:page"></div>')}
  if(header)html.push('<table>');
  draw(lines,size,bold?ink:rgb(.1,.1,.1),table,bold);
  const para=text=>new Paragraph({heading:title?'Heading1':undefined,keepNext:title||undefined,pageBreakBefore:page_break&&!table||undefined,children:[new TextRun({text,font:serif?'Times New Roman':'Arial',bold,color:bold?color:'222222',size:size*2})]});
  const tag=title?'h1':header?'th':table?'td':'p';
  html.push((header?'<thead>':'')+(table?'<tr>':'')+data.map(s=>'<'+tag+'>'+escape(s).replaceAll('\n','<br>')+'</'+tag+'>').join('')+(table?'</tr>':'')+(header?'</thead><tbody>':''));
  if(table){
   rows.push(new TableRow({tableHeader:header,cantSplit:true,children:data.map(s=>new TableCell({children:[para(s)]}))}));
  }else children.push(para(content));
 }
 end();
 return {pdf:await pdf.save(),docx:new Uint8Array(await Packer.toArrayBuffer(new Document({sections:[{children}]}))),html:new TextEncoder().encode(html.join('')+'</html>')};
}
