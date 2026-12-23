import {render} from './layout.mjs';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
const row={kind:'row',cells:['<desk>','19.99']};
const files=await render([{kind:'heading',content:'Invoice'},{...row,kind:'header'},...Array(65).fill(row)]);
assert.match(new TextDecoder().decode(files.html),/&lt;desk&gt;/);
assert.ok((await PDFDocument.load(files.pdf)).getPageCount()>1);
assert.equal(files.docx[0],80);
await assert.rejects(render([row]));
