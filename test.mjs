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
import {decodePDFRawStream,PDFArray} from 'pdf-lib';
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
