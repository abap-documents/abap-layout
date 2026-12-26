# Changes

## Unreleased

- Blocks that are no list, a block that is no object, a header or row without a list of cells and a color that is no string are refused with `Invalid layout` or `Invalid block` instead of a `TypeError`.
- The logo of the HTML fits 100 × 48 as it does in the PDF and in Word. It was always 100 wide, so a square one came out 100 high.
- The PDF repeats the header of a table on every page the table runs over, as Word does. A header no longer stands alone at the foot of a page: it moves to the page of its first row. Page breaks of long tables can move.

## 0.3.0

JavaScript only: the ABAP block check `zabapdoc_cl_adoc_layout` moves unchanged to abap-business-documents 0.7. The fonts are unchanged.

Fixes in the renderer:

- A line of the PDF ends between two words. It used to end at whatever character no longer fitted, inside a word. A word wider than its column is still cut. Line and page breaks of existing documents can move.
- `page_break` on the first block no longer leaves an empty first page in the PDF and in Word.
- A cell or a content that is no string is refused with `Invalid block` instead of a `TypeError`.
- A tab or a line break of Windows (`\r\n`) in a text was refused with `Missing glyphs`, or left a stray character. A tab is a blank now, `\r\n` a line break.
- A line break in a text was lost in the HTML output; it is a `<br>` now, as it is a new line in the PDF and in Word.

## 0.2.0

Embed fallback fonts for Central European, Cyrillic, Greek and Japanese text. Preserve editable Word and HTML output.

## 0.1.0

Shared document layout. Validate ordered heading, paragraph, header and row blocks before rendering. A header starts a table with one to eight columns.
