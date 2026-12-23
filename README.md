# abap-layout

Shared page, paragraph and table layout model for business documents in ABAP.

Validate ordered heading, paragraph, header and row blocks before rendering. A header starts a table with one to eight columns.

Install the tagged source with abapGit in its own package. Use the paired -702 tag on older systems. Run `npm ci` and `npm test` on Node 22. Checks use synthetic data and transpiled ABAP. Target system activation remains unverified.

Use `render(blocks, {color, serif, logo})` in layout.mjs for selectable PDF text, editable Word tables and HTML. See test.mjs. Use a six-digit hex color without # and optional PNG bytes. PDF uses standard fonts with embedded Noto Sans and Noto Sans JP fallback. Keep fonts/ next to the module. The regular static instances were generated from Google Fonts with fontTools (weight 400). Both OFL notices are included. Missing glyphs produce a diagnostic. Complex script shaping and bidirectional layout require additional review. Split long blocks before rendering. Pagination and font metrics differ by reader. Use page_break on headings or paragraphs.
