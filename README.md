# abap-layout

Render ordered heading, paragraph and table blocks as PDF, Word and HTML in JavaScript. The document apps bundle this module for their layout exports.

This repository holds the JavaScript renderer only. The ABAP block check `zabapdoc_cl_adoc_layout` is part of [abap-business-documents](https://github.com/abap-documents/abap-business-documents) from 0.7. The tags up to v0.2.0 and the branch `702` still contain the ABAP class as it was.

Use `render(blocks, {color, serif, logo})` in layout.mjs for selectable PDF text, editable Word tables and HTML. See test.mjs. Use a six-digit hex color without # and optional PNG bytes. PDF uses standard fonts with embedded Noto Sans and Noto Sans JP fallback. Keep fonts/ next to the module. The regular static instances were generated from Google Fonts with fontTools (weight 400). Both OFL notices are included. Missing glyphs produce a diagnostic. Complex script shaping and bidirectional layout require additional review. Lines of the PDF end between words; a word wider than its column is cut. Split long blocks before rendering. Pagination and font metrics differ by reader. Use page_break on headings or paragraphs.

Run `npm ci` and `npm test` on Node 22. The test renders a multi-page table and international text and reads the PDF back.
