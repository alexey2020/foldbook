# Foldlet

Turn a single A4 sheet into a printable 8-panel foldable booklet (16 with
double-sided printing) — like pocketmod.com, but with no login. A pure
static web page: open `index.html` in a browser, no server, no build
step, no install, no account.

The A4 sheet is a 2-column × 4-row grid, addressed internally by grid
coordinate (A1..D2) but printed with the booklet's reading-order page
number:

```
A1 A2        8 7
B1 B2   ->   1 6
C1 C2        2 5
D1 D2        3 4
```

Reading order runs down the left column (1, 2, 3), across, then back up the
right column (4, 5, 6, 7), ending on the front/back cover (8 = A1, 7 = A2).
The grid coordinate is purely internal (which physical cell, which rotation)
— .md import/export and the web editor's Page dropdown all address pages by
this reading-order number, never by coordinate.

Text in the left column (A1, B1, C1, D1) is rotated 90°. Text in the right
column (A2, B2, C2, D2) is rotated 270°.

On screen the editor shows the 16 pages upright, in reading order: front
side (pages 1-8), then back side (pages 9-16). The rotated sheet layout is
used only for printing — see
"Double-sided printing" below for how to get content onto both sides of
one physical sheet, and how the two sides line up once folded.

## Usage

Open `index.html` directly in a browser (double-click it). No server, no
build step, no network access.

- A demo booklet loads automatically: a different preset on every page, so you can see what Foldlet can do right away.
- The **Booklets…** menu in the side panel (below Format) fills all pages with a ready-made
  booklet: the demo again; guides to Microsoft PowerToys (0.102), Microsoft
  Sysinternals (suite of November 5, 2026), the Linux command line, Python
  (3.15), C++ and Claude / Claude Code; poems of the Russian Silver Age (public
  domain poets, in Russian) and of William Blake (in English); and, “For the
  curious”, seven picture books with a whole-spread poster: a tourist guide to
  the Moon, CAT 3000 (a cat's owner's manual), Coffee, a bestiary of
  impossible beasts, Into the Deep, the philosophy of time travel and the
  fourth dimension (one language each, shown in every interface language;
  their covers and posters are big `{{art}}` pictures). 16 pages
  each; headings and notes in Russian or English. Every page is easy to
  reach: 1 cover, 2–8 topics, the main cheat sheet (or a longer poem) as an
  A5 poster without page numbers and with corner ornaments on 11, 16, 12
  and 15 (open at pages 4–5 or 6–7, flip the near pages up; the cover says how), and sources plus
  notes on 9, 10, 13 and 14, the pages you only reach by turning the sheet
  inside out. Booklets
  live in `web/booklets.js` as plain page text, so every page stays editable;
  Ctrl+Z brings the previous pages back.
- Every page shows its **rendered** view by default (bold/italic/lists/
  dividers as real formatting, not raw markdown). Click a page with your
  own text to type right on it, as it will print (the cursor goes where you
  clicked); click anywhere else (or another page) to close it. Enter, the
  Format buttons, Ctrl+B/I, paste and Ctrl+Z work there; the View panel's
  **Edit pages as text (Markdown)** box opens the raw text instead. A click
  on the page number only selects the page (so Del can clear it); Esc
  closes an open page. A page with a preset is only selected by a click: it's
  set up in the Preset panel, and **Edit as text** there opens its line.
- Drag a page onto another page to swap their contents (on a touch screen,
  hold the page first). With the back side shown, any two of the 16 pages
  can be swapped.
- **Back** / **Forward** at the top of the Preset panel, beside **Clear all** (or Ctrl+Z and Ctrl+Y / Ctrl+Shift+Z
  outside text fields) step through the history of the pages: a preset,
  Del, a swap, a challenge over several pages, an import, Clear all. Text
  typed on a page counts as one step once the page is closed.
- The **Format** panel (shown when the selected page has no preset):
  its buttons (bold, italic, bullet list, numbered list, divider, table,
  picture, colors) apply to the page being edited,
  or, if none is open, to the last page clicked. The list buttons toggle: pressed on
  lines that are already that kind of list, they turn them back into plain
  lines. Bold, italic and colors toggle too: pressed on text that already has
  the style, they take it off. Over several lines (or a whole list line) the
  marks go on each line after its list marker, since marks don't span lines.
- **Show page numbers** toggles the small printed page number on every page.
  Unchecked, it's hidden and that space is freed up for content instead.
- **Back side (pages 9-16)** unchecked hides the back side on screen and
  leaves it out of printing (one A4 page). Its text is kept, and Export MD
  still saves it.
- **A5 spread inside the booklet**: opened at pages 4-5 with the
  near pages flipped up, the booklet shows pages 11, 16 (top, upside down),
  12 and 15 (bottom) as one A5 rectangle. The box puts a `{{turn}}` line on
  pages 11 and 16, which prints a page turned 180 degrees, while on screen it stays upright
  and edits like any other page (any page can have
  one; it stays with the place when pages are swapped). With the box on,
  the shown and printed page numbers follow the reading order: 11, 16, 12,
  15 become 9-12 and 10, 9, 13, 14 become 13-16 (`SPREAD_NUMBERS`,
  `shownPage`); the .md file, booklets and presets keep the sheet's numbers.
  Turning the box on or off moves the text of these eight pages so it stays
  under the number the user sees (`setSpreadTurn`); the selected page moves
  with its text. The box also turns pages 9 and 10, so the unfolded back
  side reads 9 13 14 10 / 11 15 16 12 the right way up. Booklets and .md
  files with `{{turn}}` on 11 and 16 only are upgraded on load: 9 and 10
  swap and turn (`withSpreadBack`).
- **Zoom** scales the on-screen pages.
- The language menu at the top right switches the whole site between
  English (the default), Russian and Esperanto: the interface, the help and
  the words presets print. The choice is remembered. Translations live in
  `web/i18n.js`, keyed by the English text.
- The **Help** tab explains all of this, including how to fold the printed
  sheet.
- **Export MD** downloads all 16 pages as a single `content.md`, one `## 1`
  through `## 16` section per page (in reading order). Its first line,
  `<!-- foldlet: a5-spread=on -->` (or `off`), records the A5 spread mode.
- **Import MD** loads a `.md` file split into pages by headings that name a
  page number, e.g. `## 1`. Pages without a matching heading are blanked.
  The `a5-spread` line, if any, sets the A5 spread checkbox (`{{turn}}` on
  pages 9, 10, 11 and 16 is put on or taken off to match).
  See "Markdown formatting" below for what's supported inside each section.
- **Print / Save PDF** calls the browser's print dialog.

### Markdown formatting

Page text supports a small, deliberately limited markdown subset, shown
rendered whenever a page isn't the one currently being edited, and always
rendered at print time:

- `**bold**`
- `*italic*` or `_italic_`
- `***` on its own line: a horizontal line (the Format panel has a button).
- A blank line ends a paragraph; every further blank line in a row adds an
  empty line of space.
- `- item` / `* item` for a bullet list, `1. item` for a numbered list.
  Enter at the end of an item starts the next one; Enter on an empty item
  ends the list.
- `[ ] task` / `[x] task` (also `- [ ] task`, or a bare `[ ]`): a checklist
  line with an empty or ticked box to tick by hand.
- `{{size 14}}` on its own line: the text size for the whole page, in
  points, any number (the Format panel's Text size field with its − / +
  buttons; the arrow keys step it too). The older `{{size small}}`,
  `{{size large}}` and `{{size huge}}` still work. Presets keep their own
  size. Normal is 8pt; the ready-made booklets were laid out at 7.4pt and
  get a `{{size 7.4}}` line on load (`withOldTextSize`).
- `{center}` or `{right}` at the start of a line (a paragraph line, heading,
  note or list item): that line is centered or flush right (the Format
  panel's alignment buttons). Enter carries it to the new line.
- `{red}text{/red}`: colored text within one line. Colors: `red`,
  `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `gray`. Combines
  with bold/italic (`**{blue}Title{/blue}**`) and can nest.
- Pipe tables: lines starting with `|`, cells separated by `|`. A dash line
  (`|---|---|`) after the first row makes it a header; colons in it align
  columns (`:---`, `:---:`, `---:`). Inline formatting works in cells.
- Guide elements: `# Heading`, `## Subheading`, `### ...`; `[[Ctrl]]+[[C]]`
  prints keycaps; `` `code` `` a monospace command; a `> tip` line a note on a
  colored background; `{{cover Title | subtitle | small print}}` a cover page
  with a tile picture (add `| verse` for a poetry cover with an ornament).
  `{{nonumber}}` on its own line prints the page without its number and gives
  the text that space (the booklets' A5 poster uses it). `{{corner}}` draws a
  small ornament in a page corner (on 11, 16, 12, 15 the outer corner of the A5
  spread; elsewhere `{{corner tl|tr|bl|br}}`) and keeps the text clear of it; on a page with an `{{art}}` picture it is brown like the picture.
  `{{nolines}}` drops the dashed fold lines around a page on the printed sheet
  (the A5 poster: you fold along the lines on the other side). `{{art name
  [center|right|left|bg|fold] [width mm]}}` draws a ready-made picture
  (`window.FOLDLET_ART` in web/booklets.js); `fold` puts it across the fold of
  the A5 poster, half on 11 and half on 12, or on 16 and 15.
- `![caption][img-1]` on its own line: a picture added to the booklet (picture
  button, Ctrl+V, or drop a file onto a page). Large photos are scaled down to
  1400 px on the long side. `![caption](https://...)` shows a web picture.
  Pictures fill at most the page width and shrink to fit the height left.
  Export MD writes the pictures at the end of the file as reference
  definitions (`[img-1]: data:image/...`), so the file stays self-contained
  and other markdown viewers show them too; Import MD reads them back.
- `---` on its own line: a divider. A page containing one or more dividers
  is split into equal-height rows separated by a dashed line matching the
  main page borders.

### Page presets

Click a page (it gets highlighted, and its number shows in the Preset
panel's heading), choose a **Preset**, and it fills that page with a ready-made layout right
away; changing a preset's options updates the page too. A page with text
of its own is replaced only after a confirmation (unless **Ask before a
preset replaces text** in the View panel is unchecked); a page holding
only a preset line is swapped without asking. **Blank page** clears the page and opens it for typing
(same rule: it asks first if the page has text of its own). The menu always shows the selected page's preset,
or **Blank page** for a page without one. A preset is just one directive line in the page's text, so it is
saved by Export MD, loaded by Import MD and can be edited by hand:

| Preset | Directive |
|---|---|
| Paper | `{{grid}}`, `{{lines}}`, `{{dots}}`, `{{iso}}` (isometric grid), `{{isodots}}` (isometric dots), `{{hex}}` (honeycomb); an optional step in mm, e.g. `{{grid 4}}` (defaults: 5, 7, 5, 6, 6, 7 mm) |
| **Planning** | |
| Calendar | `{{calendar 2026-11 month mon}}`: view `month`, `3months` (previous, this, next), `week` (`2026-11-25`, any day of it; a row per day) or `year` (`2026`); `mon` / `sun` = first day of the week (default: the browser's locale); no date = today |
| Checklist | `{{checklist}}` |
| Eisenhower matrix | `{{eisenhower}}` (urgent / important: do now, schedule, delegate, drop) |
| Decision | `{{decision}}` or `{{decision Move to Berlin}}` (a "Decision" line or the given title, then pros and cons columns) |
| **Journals and trackers** | |
| Gratitude journal | `{{gratitude}}` (one day: date, grateful for, best moment, mood faces) |
| Challenge (hours) | `{{hours 2026-11-25 14:30 squares marks hints}}` (100 hours; `{{hours 48 ...}}` for 48) |
| Challenge (days) | `{{days 365 2026-11-25 circles marks}}` (over 100 cells continues on the next pages) |
| Wheel of life | `{{wheel Health, Career, Money, ...}}` (3+ comma-separated areas) |
| **Cards and records** | |
| QR code / barcode | `{{barcode 4006381333931 \| Shop}}` (EAN-13 / EAN-8 / UPC-A with a valid check digit, otherwise Code 128), `{{qr any text or link \| Caption}}` (digits only: numeric mode, a smaller code); up to 3 codes on one card, a line each |
| In case of emergency | `{{ice}}`, or filled in from the panel: `{{ice name=... \| contact=... \| relation=friend \| phone=... \| blood=B+ \| allergy=no \| conditions=... \| organs=yes \| date=2026-11-29}}`; empty fields stay lines or tick boxes, the signature is by hand; blood type prints as "B (III) Rh+" |
| Shared expenses | `{{expenses 3}}` or `{{expenses Anna, Boris, Vika}}` (2-4 people; what, amount, who paid, ticks for who shares; balance per person = paid − share) |
| **Study and creativity** | |
| Cornell notes | `{{cornell}}` or `{{cornell Photosynthesis}}` (title and date line, subject, details beside key points, summary; boxed ruled rows) |
| Music staff | `{{staff 8}}` (6, 8, 10 or 12 five-line staves) |
| Storyboard | `{{storyboard 3}}` (numbered frames with two lines each; 2-3 in a column, 4 or 6 in two columns) |
| **Puzzles and coloring** | |
| Crossword (Russian) | `{{crossword 7}}` grid, `{{crossword 7 clues}}` clues for the facing page, `{{crossword 7 answers}}` (printed upside down); 12 themed ones plus a joke No. 13, built by `tools/puzzles/make_puzzles.py` from `tools/puzzles/crosswords-ru.md` |
| Word search (Russian) | `{{filword 7}}`, `{{filword 7 answers}}` (upside down); 50 ready-made |
| Sudoku | `{{sudoku 483920 medium 4}}` (seed; `easy` / `medium` / `hard`; 1, 2, 4 or 6 per page; always one solution) |
| Maze | `{{maze 483920}}` (seed; a perfect maze, top-left in, bottom-right out) |
| Mandala to color | `{{mandala 483920}}` (the number seeds the pattern: rings inside, petals / rays / scallops / star points around the edge; **New mandala** picks a new one; the title shows it) |
| Hidden poster | `{{poster mandala 483920}}`, `{{poster maze 483920}}`, `{{poster img-1}}` (`fit` = whole picture, else it fills): one A5 picture over pages 11, 12, 15 and 16, the same line on all four; each prints its quarter, 11 and 16 turned (see the A5 spread above). On other pages it shows a note |
| **Games** | |
| Chess opening | `{{opening 1}}` diagram and moves, `{{opening 1 ideas}}` ideas for the facing page; add `long` for full notation (Ng1-f3); 10 openings, built by `tools/chess/make_chess.py` |
| Chess board | `{{chess}}` starting position, `{{chess empty}}`, `{{chess FEN \| Caption}}` |
| Chess score sheet | `{{scoresheet}}` (players, event, round, date, result, 40 moves) |
| Yatzy score sheet | `{{yatzy 4}}` (1-6 players; each row has a small scoring hint) |

The block fills whatever height is left on the page, so text above it
works (add it with **Edit as text**). The panel has fields for a decision's or Cornell notes' topic, the wheel's areas and
the names for shared expenses. Month and weekday names, preset titles
and the wheel's default areas follow the site language; the default first
day of the week follows the browser's locale.

**Challenge** prints a "Challenge: 365 days" title, Start and End and a
10 × 10 grid, one cell per hour or day, to shade in with a pencil as you
go. In the editor pick **Challenge**, then the length, the unit, the cell
shape and the start. The first page holds up to 110 cells; a longer challenge goes
on to the next pages in reading order, with no title and 140 cells (14 rows)
each, every one with the same line plus `part 2`,
`part 3`, ... (the panel writes them all, shows which pages it takes, and
asks before replacing pages that hold something else; pages of an earlier,
longer run are cleared). The words after `hours` / `days` can go in any
order:

- a number: the length, N hours or N days (default 100, at most 2210).
- `part K`: this page is the challenge's K-th page (cells 111-250 on part 2,
  251-390 on part 3, ...).

- a date (and for hours a time): the start. Leave it out to print blank
  Start/End lines to fill in by hand.
- `squares` (default) or `circles`: the cell shape.
- `marks`: for hours, the cell in which each midnight falls gets a dark
  edge and the new day's date; for days, each 1st of the month gets the
  month's short name.
- `hints`: a pale hint in every cell saying when to shade it in. For
  hours it's the time that hour ends, in two rows (start 10:23 gives
  11/23, 12/23, ...); for days it's the day itself (start the 25th gives
  25, 26, ...). Either way the 100th cell's hint equals End.
- `done N`: the first N cells print shaded in grey, with the hints
  showing through, to carry a challenge over into a new booklet. In the
  editor that's **Already done**; **Up to now** (hours) or **Up to today** (days) counts the cells from the
  start to this moment.

For hours, End is the start plus 100 real hours, so if the clocks change
in between, the wall-clock End moves by an hour. For days, the start date
is day 1 and End is day 100 (start + 99 days).

Anything else is treated as plain text. This applies to the web editor's
rendered view, Print/Save PDF, and Ctrl+P alike.

## Printing

Ctrl+P (or the Print button), then:

- Destination: **Save as PDF** (or a real printer)
- Paper size: **A4**
- Margins: **None**
- Scale: **100%**
- Uncheck "Headers and footers"
- Check "Background graphics" (so the dashed fold/cut guides print)

Printing always produces 2 pages: the front sheet (1-8), then the back
sheet (9-16) on its own page, so a duplex printer puts them on opposite
sides of one physical A4 sheet. If you only want the front, print just
page 1 of the print dialog's page range.

## Double-sided printing

To use pages 9-16: print duplex, then unfold the sheet flat, flip it over
(left-to-right, like turning a book page), and fold it again the same way.

Both of your printer's duplex modes work — pick whichever it defaults to.
Physically verified by test print (front page N ends up back-to-back with
back page):

| Front page | Flip on Long Edge | Flip on Short Edge |
|---|---|---|
| 1 | 14 | 10 |
| 2 | 13 | 9  |
| 3 | 12 | 16 |
| 4 | 11 | 15 |
| 5 | 10 | 14 |
| 6 | 9  | 13 |
| 7 | 16 | 12 |
| 8 | 15 | 11 |

In practice it doesn't matter much which mode you pick: refolding the sheet
from the back reverses every crease's fold direction anyway, so neither
mode gives a "more correct" result than the other — both just land the
back's 8 pages in a different pairing with the front's 8.

## Content .md format

```md
## 1
text for page 1

## 2
text for page 2
```

- Headings are reading-order page numbers ("1".."16"), not grid coordinates
  — see the tables above for which page prints where, front and back.
- All 16 headings are optional; a missing one renders as a blank page (the
  printed page number still shows).
- Unrecognized headings are ignored with a console warning.
- If a page number appears more than once, the last section with that
  number wins, and Import MD shows a warning listing the repeated numbers.

## Comics

`comics/comics.html` is a ready-to-print pair of comics drawn in inline SVG,
one per side of the sheet: No. 1 "Moon Fishing" on the front (pages 1-8),
No. 2 "Bolt & the Sprout" on the back (9-16). Open it in a browser and
print it with the same settings as above.

Each comic has a front cover (1 / 9), a back cover (8 / 16), and one wide
panel across the 4|5 (12|13) spread. The spread is drawn once and each of
its two cells shows its half through its own `viewBox`, so the picture
lines up across the fold.

## Project structure

```
layout.css     Shared print layout (grid + rotation) — the single source of
               truth for both the on-screen editor and the printed result.
index.html     The web editor page (static, no build).
web/           Its script and styles (app.js, editor.css), help images (img/).
comics/        Printable SVG comics built on the same layout.css.
```

## Known limitations

- Very long page text is clipped rather than auto-shrunk (`overflow: hidden`)
  — keep it to roughly a short paragraph per page (about 27 lines fit).
- This is a plain 2×4 grid, not pocketmod's diagonal single-cut fold order;
  physical folding/cutting is left to you.

## Encoding

Imported `.md` files are read as UTF-8, falling back to Windows-1252
("ANSI") if the bytes aren't valid UTF-8 — this covers files saved by older
Windows editors (pre-2019 Notepad, many CSV/text exports) in the system's
legacy codepage, which otherwise corrupts accented Latin letters (é, ë,
etc.) into `�`. Files you export yourself (Export MD) are always written as
UTF-8.

## Credits

Chess pieces: the cburnett set by Colin M.L. Burnett, from
[Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces),
licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
