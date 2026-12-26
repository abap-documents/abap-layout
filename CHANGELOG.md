# Changes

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
