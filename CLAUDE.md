# Foldlet (foldbook repo)

Foldlet turns one A4 sheet into a printable 8-page pocket booklet (16 with
double-sided printing). It is a static, no-build web app. README.md is the
user-facing description; this file is for working on the code.

The owner writes in Russian; answer in Russian.

## Where things are

- `index.html` (repo root): the editor page, with the help for all three
  languages (`<article class="help-body" data-lang="en|ru|eo">`). The site
  is served from the root, so the address bar stays at the domain.
- The "What's new" tab (`#tab-changes`, also in all three languages) is
  the changelog; the footer shows the site version (`.site-version`,
  `YYYY.MM.DD`) and links to it.
- `web/app.js`: all logic, one ES5 IIFE (no modules, no build).
- `web/i18n.js`: interface translations, `window.FOLDLET_I18N.ru` and
  `.eo`, keyed by the English text. English lives in the HTML and in
  app.js; anything missing from a table stays English.
- `web/editor.css`: on-screen editor styles. `layout.css` (root): the A4
  sheet grid, page rotation and every preset's print styles; it is shared
  with the comics.
- `web/img/fold-1..6.svg`: folding pictures (help and the side panel).
- `web/index.html`: only a redirect to `../` for old links.
- `comics/`: printable comic sheets; `.claude/skills/foldbook-comic/`:
  the skill that makes them (see "Comics" below).
- `CNAME`: created by GitHub Pages for the custom domain; don't delete.

## How the app works

- 16 pages: front A1..D2 and back A1..D2 (grid cells). Users see reading
  order numbers 1-16 (`PAGE_NUMBERS`); .md import/export uses those.
- Each page is a `<textarea class="cell-content">` plus a rendered
  `.cell-print` div. Page text is a small markdown subset (bold, italic,
  lists, `---` row dividers, `{red}..{/red}` colors, pipe tables,
  `![][img-N]` pictures).
- Presets are one directive line in the page text, `{{name args}}`
  (`DIRECTIVE_RE`). `DIRECTIVES[name]` renders it; `PRESETS[key]` builds
  the line from the panel; `DIRECTIVE_PRESET` maps directive names to a
  menu key when they differ (grid/dots/lines/iso/hex -> paper,
  hours/days -> tracker, gratitude -> journal, qr/barcode -> code). `syncPresetSelect`
  shows the selected page's preset and its options in the panel.
- Seeded presets (mandala, sudoku, maze) use `seededRandom(seed)`, so the
  same line always draws the same thing; the "New ..." buttons pick a new
  seed.
- Words printed by presets come from per-language tables in app.js (via
  `words(table)` or `uiLang()`); dates go through `dateFmt()`, which has its
  own Esperanto names because Chrome has none. The default first day of
  the week follows the browser locale, not the site language.
- Prefs live in localStorage under `foldlet.*` (lang, zoom, showBack,
  askReplace).
- Ruling presets are plain SVG lines in mm, never SVG `<pattern>`: Chrome
  rasterizes patterns when printing.

## Rules

- **Bump the asset version.** `index.html` loads `layout.css`,
  `web/editor.css`, `web/i18n.js` and `web/app.js` with `?v=YYYY-MM-DD-N`.
  Change all four whenever any of those files change, or browsers mix a
  new page with old cached scripts (GitHub Pages caches for 10 minutes).
- **Changelog and version.** For changes users will notice, add a line
  to the top entry of "What's new" in all three languages (or a new
  entry dated today) and set the footer version to that date.
- **New interface text** goes in English in the HTML/app.js, with ru and
  eo entries in `web/i18n.js`. New help text goes into all three help
  articles. New presets also get a row in each help table and in README.
- **Commits** go straight to `master`, and only after the owner has
  checked the change and said to push ("пуши"). On Windows/PowerShell,
  write the commit message to a file and use `git commit -F <file>`
  (here-strings passed to git break the quoting).
- Keep the site private by design: no cookies, nothing sent anywhere
  except GoatCounter's cookie-free visit count. Don't add trackers or
  third-party widgets.

## Testing

There is no test suite; check changes in headless Chrome
(`C:\Program Files\Google\Chrome\Application\chrome.exe`):

- Copy `index.html` to a temporary file in the repo root, drop the
  GoatCounter line, add a test script before `web/app.js` that sets
  `window.confirm = function () { return true; }` (a confirm dialog hangs
  headless Chrome), then fills pages on `load`, e.g. set
  `cell-front-B1`'s value and dispatch `blur`. Delete the temp files after.
- Select a page with `document.getElementById("print-front-B1").click()`.
  Clicking focuses a textarea and scrolls, which leaves screenshots blank;
  to read results, replace `document.body.innerHTML` with a `<pre>`.
- `--screenshot=` and `--print-to-pdf=` return before the file is written:
  poll until it exists. Use a fresh `--user-data-dir` in the scratchpad
  for every run. Render PDFs to PNG with pymupdf to look at them.
- Switch language in a test by setting `#site-lang` and dispatching
  `change`.
- Syntax check: `node -e "require('vm').createScript(require('fs').readFileSync('web/app.js','utf8'))"`.

## Hosting

- GitHub Pages from `master`, folder `/`, custom domain
  https://foldlet.app (HTTPS enforced). The old
  alexey2020.github.io/foldbook address redirects there, and so does the
  previous domain foldlet.0at.ru (a Cloudflare redirect rule).
- DNS for foldlet.app is on Cloudflare: the apex has GitHub Pages' A/AAAA
  records, `www` is a CNAME to `alexey2020.github.io`, DNS only (grey
  cloud), which GitHub needs for
  its certificate.
- Visit stats: GoatCounter, alexey2020.goatcounter.com.

## Comics

- `comics/*.html` are finished printable sheets: two 8-page comics per
  sheet (front and back), built on `layout.css`, printed straight from the
  browser. No PDFs: a headless PDF broke the layout of pages 3-4.
  - `comics.html`: "Moon Fishing" and "Bolt & the Sprout", hand-drawn
    inline SVG; the reference example.
  - `hedgehog-and-dark.html`: made with the skill, SVG.
  - `moon-fishing-art.html` with `moon-fishing-art/`: generated pictures
    (JPEGs, a reference image and the spec) under SVG frames and bubbles.
- `.claude/skills/foldbook-comic/` makes new sheets: `SKILL.md` (workflow
  and page structure), `assets/template.html`, `references/drawing.md`
  (SVG art) and `references/generated-art.md` (Pollinations images),
  `scripts/generate-art.js`, `scripts/preview.ps1`. Generated art needs a
  Pollinations key in `~/.pollinations-key`, outside the repo.
