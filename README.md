# abap-layout

Render ordered heading, paragraph and table blocks as PDF, Word and HTML in JavaScript. The document apps bundle this module for their layout exports.

This repository holds the JavaScript renderer only. The ABAP block check `zabapdoc_cl_adoc_layout` is part of [abap-business-documents](https://github.com/abap-documents/abap-business-documents) from 0.7. The tags up to v0.2.0 and the branch `702` still contain the ABAP class as it was.

## Use

```js
import {render} from './layout.mjs';
const {pdf, docx, html} = await render([
  {kind: 'heading', content: 'Quotation'},
  {kind: 'paragraph', content: 'Thank you for your request.'},
  {kind: 'header', cells: ['Item', 'Net']},
  {kind: 'row', cells: ['Desk', '19.99']},
], {color: '165950', serif: false});
```

Each result is a `Uint8Array`: a PDF with selectable text, a Word file with editable tables, and an HTML page in UTF-8.

| Block | Fields |
| --- | --- |
| `heading`, `paragraph` | `content`: a text that is not empty |
| `header` | `cells`: one to eight texts. Starts a table |
| `row` | `cells`: as many texts as the header. Follows a header or a row |

All values are strings; format numbers and dates before. `page_break: true` on any block except a row starts a new page. A wrong block is refused with `Invalid block`.

| Option | Value |
| --- | --- |
| `color` | Six-digit hex color without `#` for headings and lines |
| `serif` | `true` for Times instead of Helvetica and Arial |
| `logo` | Bytes of a PNG as `Uint8Array`, scaled to fit 100 × 48 |

Keep `fonts/` next to the module. The PDF uses the standard fonts and embeds Noto Sans or Noto Sans JP for characters they do not have. The regular static instances were generated from Google Fonts with fontTools (weight 400), so headings and header cells are bold only in characters of the standard fonts. Both OFL notices are included.

## Limits

- A character without a glyph in these fonts is refused with `Missing glyphs`. Complex script shaping and bidirectional layout require additional review.
- Lines of the PDF end between words; a word wider than its column is cut.
- A block higher than a page is refused with `Split long blocks`: split it before rendering. A table that runs over a page repeats its header there; a row that fills a page on its own is drawn without it.
- Pagination and font metrics differ by reader.

## Test

Run `npm ci` and `npm test` on Node 22. The test renders a multi-page table and international text and reads the PDF back. The module itself does not use `esbuild`; app-pdf-form-editor bundles the module with the copy installed here.
