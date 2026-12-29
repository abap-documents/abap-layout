# Changes

## 0.3.1

- The HTML prints like the PDF. A word wider than its column is cut instead of pushing the columns behind it off the page, the columns have the same width, a table repeats its header on every page and a row stays on one page. On a phone the page has its own width and a margin.
- Headings and header cells are bold in the PDF, as in Word and in the HTML. Bold text is wider, so lines and page breaks can move. Characters of the fallback fonts stay regular.
- A heading or paragraph with `page_break` starts the page itself in Word. There was an empty paragraph above it. A row of a Word table is no longer split between two pages.
- A heading no longer stands alone at the foot of a page: in the PDF and in Word it moves to the page of the block below it. Page breaks can move.
- Two tables in a row stay two tables in Word. There was nothing between them, and Word joins such tables into one.
- A text with the character `U+0000` is refused with `Missing glyphs`. It made a Word file that Word does not open. The message names a control character by its code; it used to show nothing.

## 0.3.0

- Blocks that are no list, a block that is no object, a header or row without a list of cells and a color that is no string are refused with `Invalid layout` or `Invalid block` instead of a `TypeError`.
- The logo of the HTML fits 100 × 48 as it does in the PDF and in Word. It was always 100 wide, so a square one came out 100 high.
- The PDF repeats the header of a table on every page the table runs over, as Word does. A header no longer stands alone at the foot of a page: it moves to the page of its first row. Page breaks of long tables can move.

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
