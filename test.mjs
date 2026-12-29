import {render} from './layout.mjs';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
const row={kind:'row',cells:['<desk>','19.99']};
const files=await render([{kind:'heading',content:'Invoice'},{...row,kind:'header'},...Array(65).fill(row)]);
assert.match(new TextDecoder().decode(files.html),/&lt;desk&gt;/);
assert.ok((await PDFDocument.load(files.pdf)).getPageCount()>1);
assert.equal(files.docx[0],80);
await assert.rejects(render([row]));
const international=await render([{kind:'paragraph',content:'Łódź · Αθήνα · Київ · 東京'}]);
assert((await PDFDocument.load(international.pdf)).getPageCount()===1);
assert(new TextDecoder().decode(international.html).includes('東京'));

// The lines of a PDF page as they are drawn: every text run of the content stream, in order.
import {decodePDFRawStream,PDFArray,PDFName} from 'pdf-lib';
async function drawn(bytes,number=0){
 const page=(await PDFDocument.load(bytes)).getPage(number);
 const contents=page.node.Contents();
 const streams=contents instanceof PDFArray?contents.asArray().map(ref=>page.doc.context.lookup(ref)):[contents];
 const text=streams.map(s=>new TextDecoder('latin1').decode(decodePDFRawStream(s).decode())).join('\n');
 return [...text.matchAll(/<([0-9A-F]*)> Tj/g)].map(m=>m[1].replace(/../g,h=>String.fromCharCode(parseInt(h,16))));
}

// A line ends between two words, not inside one.
const sentence='Thank you for your order of fasteners, cable and accessories. We are glad to confirm it in full. As the bolts are being plated this week, we deliver the order in two parts.';
const wrapped=await drawn((await render([{kind:'paragraph',content:sentence}])).pdf);
assert.ok(wrapped.length>1);
assert.equal(wrapped.join(' '),sentence);
// A word wider than the column is still cut, and nothing of it is lost.
const serial='A'.repeat(40);
const cut=await drawn((await render([{kind:'header',cells:['Serial','Net']},{kind:'row',cells:['No '+serial,'1.00']}])).pdf);
assert.equal(cut.filter(t=>/^A+$/.test(t)).join(''),serial);
assert.ok(cut.includes('No'));
// An explicit line break still starts a line, and an empty line stays empty.
assert.deepEqual(await drawn((await render([{kind:'paragraph',content:'one\n\ntwo'}])).pdf),['one','two']);

// A page break on the first block leaves no empty page in front.
const first=await render([{kind:'heading',content:'Invoice',page_break:true},{kind:'paragraph',content:'Text',page_break:true}]);
assert.equal((await PDFDocument.load(first.pdf)).getPageCount(),2);
assert.equal(new TextDecoder().decode(first.html).split('break-before:page').length-1,1);

// A cell that is no text is refused as an invalid block.
await assert.rejects(render([{kind:'header',cells:['Item','Net']},{kind:'row',cells:['Desk',19.99]}]),/Invalid block/);
await assert.rejects(render([{kind:'paragraph',content:42}]),/Invalid block/);

// A line break of Windows and a tab are white space: the text is drawn, not refused.
assert.deepEqual(await drawn((await render([{kind:'paragraph',content:'one\r\ntwo\tthree'}])).pdf),['one','two three']);
// A line break of a text is one in the HTML too, in a paragraph and in a cell.
const broken=new TextDecoder().decode((await render([{kind:'paragraph',content:'one\r\ntwo'},{kind:'header',cells:['a\nb']},{kind:'row',cells:['c\nd']}])).html);
assert.ok(broken.includes('<p>one<br>two</p>')&&broken.includes('<th>a<br>b</th>')&&broken.includes('<td>c<br>d</td>'));

// What is no list of blocks is refused with a clear error, not with a TypeError.
for(const blocks of [undefined,null,'text',[]])await assert.rejects(render(blocks),/Invalid layout/);
for(const blocks of [[null],['text'],[{kind:'header'}],[{kind:'header',cells:'ab'}],[{kind:'header',cells:[]}],[{kind:'header',cells:Array(9).fill('a')}],[{kind:'header',cells:['a']},{kind:'row'}],[{kind:'header',cells:['a']},{kind:'row',cells:['a','b']}],[{kind:'other',content:'a'}],[{kind:'paragraph',content:''}]])
 await assert.rejects(render(blocks),/Invalid block/);
const text=[{kind:'heading',content:'Invoice'}];
for(const color of ['#165950','16595',165950,null])await assert.rejects(render(text,{color}),/Invalid layout/);
await assert.rejects(render([{kind:'paragraph',content:'\u{1F600}'}]),/Missing glyphs/);
await assert.rejects(render([{kind:'paragraph',content:'a\n'.repeat(60)}]),/Split long blocks/);
await assert.rejects(render([{...row,kind:'header'},{...row,page_break:true}]),/Start a new table/);

// The logo keeps its proportions: a square one fits the height of 48.
const logo=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const branded=await render(text,{logo});
assert.match(new TextDecoder().decode(branded.html),/<img alt="Logo" width="48" height="48" src="data:image\/png;base64,iVBOR/);
assert.equal((await PDFDocument.load(branded.pdf)).getPageCount(),1);

// A table that runs over a page repeats its header on the next page, once, and no row is lost.
const long=await render([{kind:'header',cells:['Item','Net']},...Array.from({length:65},(_,i)=>({kind:'row',cells:['Desk '+(i+1),'19.99']}))]);
const pages=(await PDFDocument.load(long.pdf)).getPageCount(),texts=[];
assert.ok(pages>1);
for(let i=0;i<pages;i++){
 const page=await drawn(long.pdf,i);
 assert.deepEqual(page.slice(0,2),['Item','Net']);
 assert.equal(page.filter(t=>t==='Item').length,1);
 texts.push(...page.filter(t=>t.startsWith('Desk')));
}
assert.deepEqual(texts,Array.from({length:65},(_,i)=>'Desk '+(i+1)));
// A header does not stay alone at the foot of a page: it moves to the page of its first row.
const foot=await render([...Array(27).fill({kind:'paragraph',content:'Text'}),{kind:'header',cells:['Item']},{kind:'row',cells:['Desk']}]);
assert.deepEqual((await drawn(foot.pdf,1)).slice(0,2),['Item','Desk']);
assert.ok(!(await drawn(foot.pdf)).includes('Item'));
// A row that fills a page leaves no room for the header: it is drawn without one.
const high=await render([{kind:'header',cells:['Item']},{kind:'row',cells:['a\n'.repeat(50)+'a']},{kind:'row',cells:['b']}]);
assert.deepEqual((await drawn(high.pdf,1)).slice(0,1),['a']);
assert.deepEqual(await drawn(high.pdf,2),['Item','b']);
// The next table does not take the header of the one before.
const two=await render([{kind:'header',cells:['Old']},{kind:'row',cells:['x']},{kind:'paragraph',content:'Text'},{kind:'header',cells:['New']},...Array(40).fill({kind:'row',cells:['y']})]);
assert.equal((await drawn(two.pdf,1))[0],'New');

// The parts of the Word file, unpacked: its body as text.
import {inflateRawSync} from 'node:zlib';
function word(bytes){
 const b=Buffer.from(bytes);
 for(let at=b.lastIndexOf('PK\x05\x06'),i=b.readUInt32LE(at+16);b.readUInt32LE(i)===0x02014b50;i+=46+b.readUInt16LE(i+28)+b.readUInt16LE(i+30)+b.readUInt16LE(i+32)){
  if(b.toString('utf8',i+46,i+46+b.readUInt16LE(i+28))!=='word/document.xml')continue;
  const local=b.readUInt32LE(i+42),from=local+30+b.readUInt16LE(local+26)+b.readUInt16LE(local+28),data=b.subarray(from,from+b.readUInt32LE(i+20));
  return (b.readUInt16LE(i+10)?inflateRawSync(data):data).toString();
 }
}
// Word joins two tables with nothing between them into one: a paragraph keeps them apart.
const twoTables=word((await render([{kind:'header',cells:['Old']},{kind:'row',cells:['x']},{kind:'header',cells:['New','Net']},{kind:'row',cells:['y','1']}])).docx);
assert.equal(twoTables.split('<w:tbl>').length-1,2);
assert.ok(!twoTables.includes('</w:tbl><w:tbl>'));
// A control character has no glyph, and Word does not open a file that holds one.
await assert.rejects(render([{kind:'paragraph',content:'a\0b'}]),/Missing glyphs: U\+0000/);
// A heading does not stay alone at the foot of a page: it moves to the page of what it is above.
for(const next of [[{kind:'paragraph',content:'Body'}],[{kind:'header',cells:['Body']},{kind:'row',cells:['x']}]]){
 const lone=await render([...Array(27).fill({kind:'paragraph',content:'Text'}),{kind:'heading',content:'Terms'},...next]);
 assert.deepEqual((await drawn(lone.pdf,1)).slice(0,2),['Terms','Body']);
 assert.ok(!(await drawn(lone.pdf)).includes('Terms'));
}
// A heading above a block that fills a page has no room there either: it stays where it is.
const above=await render([{kind:'paragraph',content:'Text'},{kind:'heading',content:'Terms'},{kind:'paragraph',content:'a\n'.repeat(50)+'a'}]);
assert.deepEqual(await drawn(above.pdf),['Text','Terms']);
// Word keeps a heading with what follows as well.
assert.equal(word((await render([...text,{kind:'paragraph',content:'Body'}])).docx).split('<w:keepNext/>').length-1,1);

// The HTML prints like the PDF: a table repeats its header on every page, a row stays on one page,
// and a word wider than its column is cut instead of pushing the next columns off the paper.
const print=new TextDecoder().decode((await render([{kind:'header',cells:['Item','Net']},{kind:'row',cells:[serial,'1.00']},{kind:'paragraph',content:'Text'}])).html);
assert.ok(print.includes('<table><thead><tr><th>Item</th><th>Net</th></tr></thead><tbody><tr><td>'+serial+'</td><td>1.00</td></tr></tbody></table><p>'));
for(const rule of ['overflow-wrap:anywhere','table-layout:fixed','tr{break-inside:avoid}'])assert.ok(print.includes(rule),rule);
// Headings and header cells are bold in the PDF too, and lines are measured in that font.
const fontsOf=async bytes=>{const page=(await PDFDocument.load(bytes)).getPage(0);return [...page.node.Resources().lookup(PDFName.of('Font')).keys()].map(k=>String(page.node.Resources().lookup(PDFName.of('Font')).lookup(k).get(PDFName.of('BaseFont'))))};
assert.deepEqual((await fontsOf((await render([{kind:'heading',content:'Invoice'},{kind:'paragraph',content:'Text'}])).pdf)).sort(),['/Helvetica','/Helvetica-Bold']);
assert.deepEqual((await fontsOf((await render([{kind:'header',cells:['Item']},{kind:'row',cells:['Desk']}],{serif:true})).pdf)).sort(),['/Times-Bold','/Times-Roman']);
// A heading that starts a page does so itself in Word, without an empty paragraph above it. A row is not split.
const paged=word((await render([...text,{kind:'heading',content:'Terms',page_break:true},{kind:'header',cells:['Item'],page_break:true},{kind:'row',cells:['Desk']}])).docx);
assert.equal(paged.split('<w:pageBreakBefore/>').length-1,2);
assert.match(paged,/<w:pageBreakBefore\/>(?:(?!<\/w:p>).)*Terms/);
assert.equal(paged.split('<w:cantSplit/>').length-1,2);
