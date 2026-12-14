(function () {
  "use strict";

  var SIDES = ["front", "back"];
  var CELL_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2", "D1", "D2"];

  // Reading-order page number for each (side, cell) — also the public .md
  // heading key (see PAGE_TO_SLOT): Import/Export MD address pages by
  // number ("1".."16"), never by internal grid coordinate. The back side
  // continues the same spiral pattern as the front, offset by 8; validated
  // against a physical duplex test print (see README's "Double-sided
  // printing" section).
  var PAGE_NUMBERS = {
    front: { A1: 8, A2: 7, B1: 1, B2: 6, C1: 2, C2: 5, D1: 3, D2: 4 },
    back: { A1: 16, A2: 15, B1: 9, B2: 14, C1: 10, C2: 13, D1: 11, D2: 12 },
  };

  // All 16 (side, cell) slots, front first, each side in CELL_ORDER.
  var SLOTS = [];
  SIDES.forEach(function (side) {
    CELL_ORDER.forEach(function (name) {
      SLOTS.push({ side: side, name: name });
    });
  });

  // "1".."16" -> {side, name}
  var PAGE_TO_SLOT = {};
  SLOTS.forEach(function (slot) {
    PAGE_TO_SLOT[String(PAGE_NUMBERS[slot.side][slot.name])] = slot;
  });

  // The demo booklet: a different preset on every page, so the first visit
  // shows what Foldlet can do. Fixed seeds draw the same puzzles every time;
  // the calendar shows the current month.
  var DEMO_CONTENT = {
    "1": "{{calendar}}",
    "2": "{{checklist}}",
    "3": "{{eisenhower}}",
    "4": "{{decision}}",
    "5": "{{days circles hints}}",
    "6": "{{gratitude}}",
    "7": "{{sudoku 314 easy 1}}",
    "8": "{{maze 4242}}",
    "9": "{{lines}}",
    "10": "{{expenses 3}}",
    "11": "{{wheel}}",
    "12": "{{mandala 777}}",
    "13": "{{yatzy 4}}",
    "14": "{{qr https://foldlet.app | Foldlet}}",
    "15": "{{ice}}",
    "16": "{{hex}}"
  };

  function cellEl(side, name) {
    return document.getElementById("cell-" + side + "-" + name);
  }

  // Pictures added to the booklet, "img-1" -> data URL. Page text refers to
  // them as "![caption][img-1]" so the text stays short and readable; Export
  // MD appends them as markdown reference definitions ("[img-1]: data:...").
  var images = {};

  function addImage(dataUrl) {
    var n = 1;
    while (images["img-" + n]) n++;
    images["img-" + n] = dataUrl;
    return "img-" + n;
  }

  // Fills every page from a page-number -> text table: the demo, or a
  // ready-made booklet from web/booklets.js in the site language (English
  // when it has none). A booklet that uses pages 9-16 shows the back side.
  // Back (Ctrl+Z) brings the old pages back.
  function loadBooklet(key, keepSides) {
    var pages = DEMO_CONTENT;
    if (key !== "demo") {
      var book = (window.FOLDLET_BOOKLETS || {})[key];
      if (!book) return;
      pages = withSpreadBack(book[uiLang()] || book.en);
    }
    pages = withOldTextSize(pages);
    images = {};
    var back = false;
    SLOTS.forEach(function (slot) {
      var page = String(PAGE_NUMBERS[slot.side][slot.name]);
      cellEl(slot.side, slot.name).value = pages[page] || "";
      if (pages[page] && slot.side === "back") back = true;
    });
    var showBack = document.getElementById("show-back");
    if (back && !keepSides && !showBack.checked) {
      showBack.checked = true;
      showBack.dispatchEvent(new Event("change"));
    }
    renderAllCells();
  }

  // A drawn ornament for poetry covers: a lyre-like flourish of two
  // mirrored scrolls with leaves, a lozenge in the middle.
  var VERSE_ORNAMENT =
    '<svg class="cover-ornament" viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="0.7" stroke-linecap="round">' +
    '<g id="orn-half">' +
    '<path d="M30 15 C24 15 20 10 15 10 C9 10 6 14 8 18 C10 21 15 20 14 16 C13.4 13.6 10.5 14.2 11 16.2"/>' +
    '<path d="M30 15 C25 16 22 21 16 22.5 C11 23.7 5 22 3 18"/>' +
    '<path d="M19 11.2 C18 8 20 6 22.5 5.5 C22.4 8.2 21 10.4 19 11.2Z"/>' +
    '<path d="M22 20.4 C22.8 23.4 25 25 27.5 25 C26.8 22.5 24.6 20.8 22 20.4Z"/>' +
    '<path d="M3 18 C2 16.5 2.2 15 3.4 14"/>' +
    "</g>" +
    '<use href="#orn-half" transform="translate(60 0) scale(-1 1)"/>' +
    '<path d="M30 11 L33 15 L30 19 L27 15Z" fill="currentColor" stroke="none"/>' +
    "</svg>";

  // A guide's title page: {{cover Title | subtitle | small print}}, under
  // a mosaic of tool tiles; with a 4th field "verse", a book of poems:
  // a serif title between two ornaments.
  // "{{corner}}": a small ornament in one corner of the page, e.g. the four
  // outer corners of the A5 poster. "tl", "tr", "bl" or "br" picks the
  // corner; without one, the A5 spread pages pick their outer corner (11
  // top left, 16 top right, 12 bottom left, 15 bottom right; 11 and 16 need
  // {{turn}} to face the right way). The text moves away from it (CSS).
  var CORNER_OF_PAGE = { "11": "tl", "16": "tr", "12": "bl", "15": "br" };

  function renderCorner(arg) {
    var where = (arg || "").trim().toLowerCase();
    if (!/^(tl|tr|bl|br)$/.test(where)) {
      var page = renderingSlot && String(PAGE_NUMBERS[renderingSlot.side][renderingSlot.name]);
      where = CORNER_OF_PAGE[page] || "tl";
    }
    return '<div class="page-corner corner-' + where + '" aria-hidden="true">' +
      '<svg viewBox="0 0 11 11" width="11mm" height="11mm" fill="none" stroke="currentColor" stroke-linecap="round">' +
      '<path stroke-width="0.35" d="M0.5 10.5 V3 Q0.5 0.5 3 0.5 H10.5"/>' +
      '<path stroke-width="0.25" d="M1.9 7 V3.6 Q1.9 1.9 3.6 1.9 H7"/>' +
      '<circle cx="0.5" cy="10.5" r="0.4" fill="currentColor" stroke="none"/>' +
      '<circle cx="10.5" cy="0.5" r="0.4" fill="currentColor" stroke="none"/>' +
      '<circle cx="1.9" cy="7" r="0.28" fill="currentColor" stroke="none"/>' +
      '<circle cx="7" cy="1.9" r="0.28" fill="currentColor" stroke="none"/>' +
      "</svg></div>";
  }

  // "{{art name [place] [width] [x]}}": a picture from window.FOLDLET_ART
  // (booklets.js). place: "center" (default; a block in the text), "right"
  // or "left" (beside the lines that follow, taking no room, so those lines
  // must be short), "bg" (faint, at the bottom, behind the text) or "fold"
  // (on the A5 spread: centred on the fold between 11 and 12 or 16 and 15,
  // each page printing its half). width in mm; x: the picture's centre in mm
  // from the page's left edge (default: the middle).
  var FOLD_EDGE = { "11": "bottom", "16": "bottom", "12": "top", "15": "top" };

  function renderArt(arg) {
    var parts = (arg || "").trim().split(/\s+/);
    var art = (window.FOLDLET_ART || {})[(parts[0] || "").toLowerCase()];
    if (!art) return "";
    var place = (parts[1] || "center").toLowerCase();
    var width = parseFloat(parts[2]) || art.width || 30;
    var height = width * art.h / art.w;
    var x = parseFloat(parts[3]);
    var pic = '<svg viewBox="0 0 ' + art.w + " " + art.h + '" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' + art.svg + "</svg>";
    var size = "width:" + width + "mm;height:" + height.toFixed(2) + "mm;";
    var left = "left:" + ((isNaN(x) ? 74.25 / 2 : x) - width / 2).toFixed(2) + "mm;";
    if (place === "fold") {
      var page = renderingSlot && String(PAGE_NUMBERS[renderingSlot.side][renderingSlot.name]);
      var edge = FOLD_EDGE[page] || "bottom";
      // The spacer keeps the text off the picture: at the top of the text on
      // 12 and 15, pushed to the bottom on 11 and 16 (layout.css).
      var room = height / 2 - (edge === "top" ? 2 : 3) + 1.5;
      return '<div class="page-art art-fold" aria-hidden="true" style="' + size + left + edge + ":" + (-height / 2).toFixed(2) + 'mm">' + pic + "</div>" +
        '<div class="art-room art-room-' + edge + '" style="height:' + Math.max(0, room).toFixed(2) + 'mm"></div>';
    }
    if (place === "bg") {
      return '<div class="page-art art-bg" aria-hidden="true" style="' + size + left + '">' + pic + "</div>";
    }
    if (place === "right" || place === "left") {
      // the anchor spans the text column, 5mm in from the page edges
      var side = isNaN(x) ? place + ":0;" : "left:" + (x - 5 - width / 2).toFixed(2) + "mm;";
      return '<div class="art-anchor"><div class="page-art art-side" aria-hidden="true" style="' + size + side + '">' + pic + "</div></div>";
    }
    return '<div class="page-art art-center" aria-hidden="true" style="' + size + '">' + pic + "</div>";
  }

  function renderCover(arg) {
    var parts = (arg || "").split("|").map(function (s) { return s.trim(); });
    if ((parts[3] || "").toLowerCase() === "verse") {
      return presetBlock(
        "cover cover-verse",
        VERSE_ORNAMENT +
          '<div class="cover-title">' + inlineMd(escapeHtml(parts[0] || "")) + "</div>" +
          (parts[1] ? '<div class="cover-sub">' + inlineMd(escapeHtml(parts[1])) + "</div>" : "") +
          VERSE_ORNAMENT.replace('class="cover-ornament"', 'class="cover-ornament cover-ornament-low"') +
          (parts[2] ? '<div class="cover-note">' + inlineMd(escapeHtml(parts[2])) + "</div>" : "")
      );
    }
    var colors = ["#1565c0", "#e8710a", "#2e7d32", "#7b1fa2", "#d32f2f", "#00838f", "#c79100", "#d81b60", "#455a64"];
    var glyphs = [
      // window zones, a cursor, a magnifier, a pipette, a key, text lines,
      // a ruler, a pin, a folder: simple strokes on 10x10 tiles
      "M2.5 3h5v4h-5zM5 3v4",
      "M3 2.5l4 3.5-2 .3 1.2 2.2-.9.5-1.2-2.2-1.1 1.4z",
      "M4.3 4.3m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M5.6 5.6l2 2",
      "M6.8 2.8l.9.9-3.6 3.6-1.3.4.4-1.3zM6 3.6l.9.9",
      "M2.5 3.5h5v3h-5zM3.6 4.6h.4M5 4.6h.4M6.2 4.6h.4M3.8 5.6h2.4",
      "M2.6 3h4.8M2.6 4.6h4.8M2.6 6.2h3",
      "M2 6.5l4.5-4.5 1.5 1.5-4.5 4.5zM3.6 5.9l.6.6M4.6 4.9l.6.6M5.6 3.9l.6.6",
      "M5 2.5l2.5 2.5-1 .5-1.5 1.5v1.2l-3-3h1.2l1.5-1.5z M3.6 6.4l-1.3 1.3",
      "M2.5 3.3h2l.7.8h2.3v3.5h-5z"
    ];
    var tiles = "";
    for (var i = 0; i < 9; i++) {
      var x = (i % 3) * 11, y = Math.floor(i / 3) * 11;
      tiles += '<g transform="translate(' + x + " " + y + ')"><rect width="10" height="10" rx="2.2" fill="' + colors[i] + '"/>' +
        '<path d="' + glyphs[i] + '" fill="none" stroke="#fff" stroke-width="0.55" stroke-linecap="round" stroke-linejoin="round"/></g>';
    }
    return presetBlock(
      "cover",
      '<svg class="cover-tiles" viewBox="-0.5 -0.5 33 33" xmlns="http://www.w3.org/2000/svg">' + tiles + "</svg>" +
        '<div class="cover-title">' + inlineMd(escapeHtml(parts[0] || "")) + "</div>" +
        (parts[1] ? '<div class="cover-sub">' + inlineMd(escapeHtml(parts[1])) + "</div>" : "") +
        (parts[2] ? '<div class="cover-note">' + inlineMd(escapeHtml(parts[2])) + "</div>" : "")
    );
  }

  function clearAll() {
    images = {};
    // The A5 spread's {{turn}} lines stay: the checkbox is still on.
    SLOTS.forEach(function (slot) {
      var ta = cellEl(slot.side, slot.name);
      ta.value = withTurn("", hasTurnLine(ta.value));
    });
    renderAllCells();
  }

  // --- Print rendering: bold/italic/lists, dividers ---

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // {red}text{/red}: colored text within one line. Repeated so a color can
  // sit inside another one ({red}a {blue}b{/blue} c{/red}).
  var COLORS = ["red", "orange", "yellow", "green", "blue", "purple", "pink", "gray"];
  var COLOR_RE = new RegExp("\\{(" + COLORS.join("|") + ")\\}(.+?)\\{\\/\\1\\}", "g");

  // [[Key]] keycaps and `code`, for guides. Their contents are shielded
  // from the bold/italic rules (a backtick key, "*", "_").
  function shieldMd(s) {
    return s.replace(/`/g, "&#96;").replace(/\*/g, "&#42;").replace(/_/g, "&#95;");
  }

  function inlineMd(escaped) {
    // Code first, with its brackets shielded too, so `[[nodiscard]]` stays
    // code instead of becoming a key.
    var text = escaped
      .replace(/`([^`]+)`/g, function (m, code) {
        return "<code>" + shieldMd(code).replace(/\[/g, "&#91;").replace(/\]/g, "&#93;") + "</code>";
      })
      .replace(/\[\[([^\[\]]+?)\]\]/g, function (m, key) {
        return "<kbd>" + shieldMd(key) + "</kbd>";
      });
    var prev;
    do {
      prev = text;
      text = text.replace(COLOR_RE, '<span class="ink-$1">$2</span>');
    } while (text !== prev);
    text = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, "<em>$1</em>");
    text = text.replace(/_(.+?)_/g, "<em>$1</em>");
    return text;
  }

  // --- Page presets ---
  //
  // A preset is a single directive line in the page's markdown, e.g.
  // "{{grid}}" or "{{calendar 2026-11}}". It renders as a block that fills
  // whatever height is left on the page below any text above it. Keeping
  // presets as plain text means they survive Export/Import MD unchanged and
  // can be edited by hand like the rest of the page.

  var DIRECTIVE_RE = /^\{\{\s*([a-z]+)(?:\s+(.*?))?\s*\}\}$/i;

  // Inline SVG ids are document-global, so every rendered wheel needs its
  // own ids (16 pages can each hold one).
  var idSeq = 0;

  // --- Site language: English (the text in the page), Russian or
  // Esperanto. It sets the interface, the help and the words presets print
  // (month names, titles, the Yatzy sheet).
  var LANGS = ["en", "ru", "eo"];
  var siteLang = "en";

  function uiLang() {
    return siteLang;
  }

  // English text -> the current language; "{n}" gets n.
  function t(text, n) {
    var table = (window.FOLDLET_I18N || {})[siteLang] || {};
    var out = table.hasOwnProperty(text) ? table[text] : text;
    return n === undefined ? out : out.replace("{n}", n);
  }

  // Chrome has no Esperanto date names, so Esperanto gets its own
  // formatter for the few formats Foldlet uses; other languages use Intl.
  var EO_MONTHS = ["januaro", "februaro", "marto", "aprilo", "majo", "junio", "julio", "aŭgusto",
    "septembro", "oktobro", "novembro", "decembro"];
  var EO_DAYS = ["dimanĉo", "lundo", "mardo", "merkredo", "ĵaŭdo", "vendredo", "sabato"];

  function dateFmt(lang, opts) {
    if (lang !== "eo") return new Intl.DateTimeFormat(lang, opts);
    function format(d) {
      var day = EO_DAYS[d.getDay()];
      var month = EO_MONTHS[d.getMonth()];
      if (opts.weekday && opts.day) return day + ", " + d.getDate() + "-a de " + month;
      if (opts.weekday === "long") return day;
      if (opts.weekday === "narrow") return day.charAt(0).toUpperCase();
      if (opts.weekday) return day.slice(0, 2);
      if (opts.day) return d.getDate() + "-a de " + month + (opts.year ? " " + d.getFullYear() : "");
      if (opts.month === "short") return month.slice(0, 3);
      return month;
    }
    return {
      format: format,
      formatRange: function (a, b) {
        if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) return a.getDate() + "–" + format(b);
        if (a.getFullYear() === b.getFullYear()) return a.getDate() + "-a de " + EO_MONTHS[a.getMonth()] + " – " + format(b);
        return format(a) + " – " + format(b);
      },
    };
  }

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  // Page-sized ruling, drawn as plain vector lines/dots with mm coordinates
  // (SVG x/y/r accept units). Deliberately not an SVG <pattern>: Chrome
  // rasterizes pattern fills when printing, so they come out blurry in the
  // PDF. The marks cover the largest possible page (75 x 105mm) and the
  // SVG clips whatever doesn't fit.
  var RULE_COLOR = "#a8a8a8";

  function rulingSvg(inner) {
    return '<svg class="preset-svg" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">' + inner + "</svg>";
  }

  function hLine(yMm) {
    return '<line x1="0" x2="100%" y1="' + yMm + 'mm" y2="' + yMm + 'mm"/>';
  }

  function vLine(xMm) {
    return '<line y1="0" y2="100%" x1="' + xMm + 'mm" x2="' + xMm + 'mm"/>';
  }

  function presetBlock(kind, inner) {
    return '<div class="preset preset-' + kind + '">' + inner + "</div>";
  }

  // 1 = Monday ... 7 = Sunday, from the browser's locale where supported.
  function firstDayOfWeek(lang) {
    try {
      var loc = new Intl.Locale(lang);
      var info = loc.getWeekInfo ? loc.getWeekInfo() : loc.weekInfo;
      if (info && info.firstDay) return info.firstDay;
    } catch (e) {}
    return 1;
  }

  // {{calendar [period] [month|3months|week|year] [mon|sun]}}, words in any
  // order. The period is YYYY, YYYY-MM or YYYY-MM-DD (any day of the
  // week); missing = today. The view defaults to month (year if only a
  // year is given); the first day of the week to the browser's locale.
  var CAL_VIEWS = ["month", "3months", "week", "year"];

  function parseCalendarArgs(arg) {
    var now = new Date();
    var o = { view: "", year: now.getFullYear(), month: now.getMonth(), day: now.getDate(), start: 0 };
    var yearOnly = false;
    (arg || "").split(/\s+/).filter(Boolean).forEach(function (w) {
      var lw = w.toLowerCase();
      var m;
      if (CAL_VIEWS.indexOf(lw) !== -1) o.view = lw;
      else if (lw === "mon") o.start = 1;
      else if (lw === "sun") o.start = 7;
      else if ((m = /^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/.exec(w))) {
        o.year = +m[1];
        yearOnly = !m[2];
        o.month = m[2] && +m[2] >= 1 && +m[2] <= 12 ? +m[2] - 1 : 0;
        var dim = new Date(o.year, o.month + 1, 0).getDate();
        o.day = m[3] && +m[3] >= 1 && +m[3] <= dim ? +m[3] : 1;
      }
    });
    if (!o.view) o.view = yearOnly ? "year" : "month";
    return o;
  }

  function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function isWeekend(dow) {
    return dow === 0 || dow === 6;
  }

  // One month: its title and a 7-column grid. startDay uses getDay()
  // numbering (0 = Sunday). sixRows pads every month to 6 week rows so the
  // months of a year line up.
  function monthBlock(year, month, startDay, lang, opts) {
    var first = new Date(year, month, 1);
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var monthName = dateFmt(lang, { month: "long" }).format(first);
    var title = opts.title || capitalize(monthName) + (opts.noYear ? "" : " " + year);
    var weekdayFmt = dateFmt(lang, { weekday: opts.narrow ? "narrow" : "short" });
    var head = "";
    for (var i = 0; i < 7; i++) {
      // 2023-01-01 was a Sunday, so day (1 + n) has getDay() === n.
      var wd = (startDay + i) % 7;
      head += '<div class="cal-head' + (isWeekend(wd) ? " cal-weekend" : "") + '">' +
        escapeHtml(weekdayFmt.format(new Date(2023, 0, 1 + wd))) + "</div>";
    }
    var lead = (first.getDay() - startDay + 7) % 7;
    var total = opts.sixRows ? 42 : Math.ceil((lead + daysInMonth) / 7) * 7;
    var cells = "";
    for (var c = 0; c < total; c++) {
      var day = c - lead + 1;
      var cls = "cal-day" + (isWeekend((startDay + c) % 7) ? " cal-weekend" : "");
      cells += day >= 1 && day <= daysInMonth
        ? '<div class="' + cls + '">' + day + "</div>"
        : '<div class="' + cls + ' cal-empty"></div>';
    }
    return '<div class="cal-month">' +
      '<div class="cal-title">' + escapeHtml(title) + "</div>" +
      '<div class="cal-grid" style="grid-template-rows:auto repeat(' + total / 7 + ',1fr)">' + head + cells + "</div></div>";
  }

  // A week: one row per day, room to write in each.
  function weekBlock(o, startDay, lang) {
    var anchor = new Date(o.year, o.month, o.day);
    var first = new Date(o.year, o.month, o.day - ((anchor.getDay() - startDay + 7) % 7));
    var last = new Date(first.getFullYear(), first.getMonth(), first.getDate() + 6);
    var rangeFmt = dateFmt(lang, { day: "numeric", month: "long", year: "numeric" });
    var title = rangeFmt.formatRange ? rangeFmt.formatRange(first, last) : rangeFmt.format(first) + " – " + rangeFmt.format(last);
    var dayFmt = dateFmt(lang, { weekday: "long", day: "numeric", month: "long" });
    var rows = "";
    for (var i = 0; i < 7; i++) {
      var d = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i);
      rows += '<div class="cal-wday' + (isWeekend(d.getDay()) ? " cal-weekend" : "") + '">' +
        escapeHtml(capitalize(dayFmt.format(d))) + "</div>";
    }
    return '<div class="cal-title">' + escapeHtml(title) + '</div><div class="cal-week">' + rows + "</div>";
  }

  function renderCalendar(arg) {
    var lang = uiLang();
    var o = parseCalendarArgs(arg);
    var startDay = (o.start || firstDayOfWeek(navigator.language || "en")) % 7; // JS getDay(): 0 = Sunday
    var inner;
    if (o.view === "week") {
      inner = weekBlock(o, startDay, lang);
    } else if (o.view === "3months") {
      inner = '<div class="cal-months">';
      for (var k = -1; k <= 1; k++) {
        var d = new Date(o.year, o.month + k, 1);
        inner += monthBlock(d.getFullYear(), d.getMonth(), startDay, lang, {});
      }
      inner += "</div>";
    } else if (o.view === "year") {
      inner = '<div class="cal-title">' + o.year + '</div><div class="cal-year">';
      for (var m = 0; m < 12; m++) {
        inner += monthBlock(o.year, m, startDay, lang, { noYear: true, narrow: true, sixRows: true });
      }
      inner += "</div>";
    } else {
      inner = monthBlock(o.year, o.month, startDay, lang, {});
    }
    return presetBlock("calendar cal-view-" + o.view, inner);
  }

  // --- Paper rulings. Each takes a step in mm ({{grid 4}}); without one,
  // or with one out of range, the default below.
  var PAPER_STEP = { grid: 5, lines: 7, dots: 5, iso: 6, isodots: 6, hex: 7 };

  function paperStep(kind, arg) {
    var v = parseFloat(String(arg || "").replace(",", "."));
    return v >= 2 && v <= 30 ? v : PAPER_STEP[kind];
  }

  function renderGrid(arg) {
    var s = paperStep("grid", arg);
    var lines = "";
    for (var y = 0; y <= 105; y += s) lines += hLine(+(y + 0.1).toFixed(2));
    for (var x = 0; x <= 75; x += s) lines += vLine(+(x + 0.1).toFixed(2));
    return presetBlock("grid", rulingSvg('<g stroke="' + RULE_COLOR + '" stroke-width="0.2mm">' + lines + "</g>"));
  }

  function renderDots(arg) {
    var s = paperStep("dots", arg);
    var dots = "";
    for (var y = s / 2; y < 105; y += s) {
      for (var x = s / 2; x < 75; x += s) dots += '<circle cx="' + x.toFixed(2) + 'mm" cy="' + y.toFixed(2) + 'mm" r="0.3mm"/>';
    }
    return presetBlock("dots", rulingSvg('<g fill="#8a8a8a">' + dots + "</g>"));
  }

  function renderLines(arg) {
    var s = paperStep("lines", arg);
    var lines = "";
    for (var y = s; y <= 105; y += s) lines += hLine(+(y - 0.1).toFixed(2));
    return presetBlock("lines", rulingSvg('<g stroke="' + RULE_COLOR + '" stroke-width="0.2mm">' + lines + "</g>"));
  }

  // Rows sit in a grid of fixed-height tracks: repeat(auto-fill, ...) makes
  // only as many tracks as fit whole, and surplus rows land in 0-height
  // implicit tracks and are clipped — so the page never ends on half a box.
  function renderChecklist() {
    var rows = "";
    for (var i = 0; i < 30; i++) {
      rows += '<div class="check-row"><div class="check-line"><span class="check-box"></span></div></div>';
    }
    return presetBlock("checklist", rows);
  }

  var WHEEL_LABELS = {
    ru: ["Здоровье", "Карьера", "Финансы", "Отношения", "Семья", "Друзья", "Развитие", "Отдых"],
    en: ["Health", "Career", "Money", "Love", "Family", "Friends", "Growth", "Fun"],
    eo: ["Sano", "Kariero", "Mono", "Amo", "Familio", "Amikoj", "Kresko", "Amuzo"],
  };

  function defaultWheelLabels() {
    return WHEEL_LABELS[uiLang().slice(0, 2).toLowerCase()] || WHEEL_LABELS.en;
  }

  // A wheel of life: one sector per label, 10 concentric rings to shade in
  // a 1-10 score per area. Labels are a comma-separated directive argument.
  function renderWheel(arg) {
    var labels = (arg || "")
      .split(",")
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean);
    if (labels.length < 3) labels = defaultWheelLabels();
    var R = 80;
    var n = labels.length;
    var wheelId = "fb-wheel-" + ++idSeq;
    var svg = "";
    for (var ring = 1; ring <= 10; ring++) {
      var outer = ring === 10;
      svg += '<circle r="' + (R * ring) / 10 + '" fill="none" stroke="' + (outer ? "#555" : "#c8c8c8") +
        '" stroke-width="' + (outer ? 1.2 : 0.6) + '"/>';
    }
    for (var i = 0; i < n; i++) {
      // Sector boundaries start at 12 o'clock; labels sit mid-sector.
      var a = (2 * Math.PI * i) / n - Math.PI / 2;
      svg += '<line x1="0" y1="0" x2="' + (R * Math.cos(a)).toFixed(2) + '" y2="' + (R * Math.sin(a)).toFixed(2) +
        '" stroke="#555" stroke-width="0.8"/>';
      // Each label follows an arc just outside its sector. Upper-half arcs
      // run clockwise with the baseline on the arc; lower-half arcs run
      // counter-clockwise (so the text still reads left to right, upright)
      // on a larger radius, since there the glyphs hang toward the centre.
      var a0 = a + 0.04;
      var a1 = a + (2 * Math.PI) / n - 0.04;
      var lower = Math.sin(a + Math.PI / n) > 0;
      var r = lower ? R + 11 : R + 3;
      var from = lower ? a1 : a0;
      var to = lower ? a0 : a1;
      var pid = wheelId + "-" + i;
      svg += '<path id="' + pid + '" fill="none" d="M' + (r * Math.cos(from)).toFixed(2) + " " + (r * Math.sin(from)).toFixed(2) +
        "A" + r + " " + r + " 0 0 " + (lower ? 0 : 1) + " " + (r * Math.cos(to)).toFixed(2) + " " + (r * Math.sin(to)).toFixed(2) + '"/>';
      svg += '<text text-anchor="middle"><textPath href="#' + pid + '" startOffset="50%">' + escapeHtml(labels[i]) +
        "</textPath></text>";
    }
    var half = R + 14;
    return presetBlock(
      "wheel",
      '<div class="wheel-title">' + escapeHtml({ ru: "Колесо баланса", eo: "Rado de la vivo" }[uiLang()] || "Wheel of life") + "</div>" +
      '<svg class="preset-svg" xmlns="http://www.w3.org/2000/svg" viewBox="' + -half + " " + -half + " " + 2 * half + " " + 2 * half +
        '" preserveAspectRatio="xMidYMid meet">' + svg + "</svg>"
    );
  }

  // --- Mandala to color in ---
  //
  // {{mandala 483920}}: the number seeds a random generator, so the same
  // line always draws the same mandala (it survives re-rendering and
  // Export/Import), while each Apply picks a new number. Any text works as
  // a seed too. Rings are drawn from the outside in, every shape filled
  // white, so each ring's shapes neatly cover the one before: the result
  // is a set of closed regions to color.

  function seededRandom(seedText) {
    var h = 2166136261;
    for (var i = 0; i < seedText.length; i++) h = Math.imul(h ^ seedText.charCodeAt(i), 16777619);
    var a = h >>> 0;
    return function () {
      // mulberry32
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function renderMandala(arg) {
    var seed = String(arg || "1").trim();
    return presetBlock(
      "mandala",
      '<div class="mandala-title">' + ({ ru: "Мандала ", eo: "Mandalo " }[uiLang()] || "Mandala ") + escapeHtml(seed) + "</div>" +
      '<svg class="preset-svg" xmlns="http://www.w3.org/2000/svg" viewBox="-98 -98 196 196" preserveAspectRatio="xMidYMid meet">' +
        mandalaShapes(seed) + "</svg>"
    );
  }

  // The mandala's drawing, centred on 0,0 with radius 96, for a 196-unit
  // viewBox; the poster places it with a transform.
  function mandalaShapes(seed) {
    var rand = seededRandom(seed);
    var pick = function (list) {
      return list[Math.floor(rand() * list.length)];
    };
    var between = function (lo, hi) {
      return lo + rand() * (hi - lo);
    };
    var f = function (n) {
      return n.toFixed(2);
    };
    var pt = function (r, a) {
      return f(r * Math.cos(a)) + " " + f(r * Math.sin(a));
    };
    var circle = function (r) {
      return '<circle r="' + f(r) + '"/>';
    };

    // Ring boundaries: a centre disc, then 4-6 rings of varied width inside
    // Rin. Between Rin and R the outline: petals, rays, scallops or star
    // points, never a plain circle.
    var R = 96;
    var Rin = R * between(0.6, 0.7);
    var centre = between(6, 10);
    var count = 4 + Math.floor(rand() * 3);
    var weights = [];
    var sum = 0;
    for (var i = 0; i < count; i++) {
      weights.push(between(0.7, 1.6));
      sum += weights[i];
    }
    var edges = [centre];
    for (i = 0; i < count; i++) edges.push(edges[i] + ((Rin - centre) * weights[i]) / sum);

    var base = pick([8, 10, 12, 16]);
    var svg = "";

    // Each motif fills the ring r0..r1 with m copies around the circle.
    var MOTIFS = {
      // Pointed petals, often with a smaller petal inside.
      petals: function (r0, r1, m, off) {
        var out = "";
        var w = (Math.PI / m) * between(0.75, 1);
        var inner = rand() < 0.6;
        for (var k = 0; k < m; k++) {
          var a = (2 * Math.PI * k) / m + off;
          out += petalPath(r0, r1, a, w);
          if (inner) out += petalPath(r0 + (r1 - r0) * 0.22, r1 - (r1 - r0) * 0.25, a, w * 0.45);
        }
        return out;
      },
      // Rounded lobes; at full width they touch and make a scalloped ring.
      lobes: function (r0, r1, m, off) {
        var out = "";
        var w = (Math.PI / m) * pick([1, 1, 0.85]);
        var inner = rand() < 0.5;
        for (var k = 0; k < m; k++) {
          var a = (2 * Math.PI * k) / m + off;
          out += lobePath(r0, r1, a, w);
          if (inner) out += lobePath(r0, r0 + (r1 - r0) * 0.55, a, w * 0.55);
        }
        return out;
      },
      // A ring of circles, sometimes with a dot or a second circle inside.
      beads: function (r0, r1, m, off) {
        var out = "";
        var rm = (r0 + r1) / 2;
        var c = Math.min((r1 - r0) / 2, rm * Math.sin(Math.PI / m)) * 0.92;
        var inner = pick([0, 0.5, 0.22]);
        for (var k = 0; k < m; k++) {
          var a = (2 * Math.PI * k) / m + off;
          var x = f(rm * Math.cos(a));
          var y = f(rm * Math.sin(a));
          out += '<circle cx="' + x + '" cy="' + y + '" r="' + f(c) + '"/>';
          if (inner) out += '<circle cx="' + x + '" cy="' + y + '" r="' + f(c * inner) + '"/>';
        }
        return out;
      },
      // A star of triangular teeth, sometimes doubled.
      teeth: function (r0, r1, m, off) {
        var star = function (rIn, rOut, shift) {
          var d = "";
          for (var k = 0; k < m; k++) {
            var a = (2 * Math.PI * k) / m + off + shift;
            d += (k ? "L" : "M") + pt(rIn, a - Math.PI / m) + "L" + pt(rOut, a);
          }
          return '<path d="' + d + 'Z"/>';
        };
        var out = star(r0, r1, 0);
        if (rand() < 0.5) out += star(r0, r0 + (r1 - r0) * 0.55, Math.PI / m);
        return out;
      },
      // Diamonds standing on the ring, with a smaller one inside.
      diamonds: function (r0, r1, m, off) {
        var out = "";
        var rm = (r0 + r1) / 2;
        var w = (Math.PI / m) * 0.8;
        for (var k = 0; k < m; k++) {
          var a = (2 * Math.PI * k) / m + off;
          out += '<path d="M' + pt(r0, a) + "L" + pt(rm, a - w) + "L" + pt(r1, a) + "L" + pt(rm, a + w) + 'Z"/>';
          out += '<path d="M' + pt(r0 + (r1 - r0) * 0.25, a) + "L" + pt(rm, a - w * 0.45) + "L" +
            pt(r1 - (r1 - r0) * 0.25, a) + "L" + pt(rm, a + w * 0.45) + 'Z"/>';
        }
        return out;
      },
    };

    function petalPath(r0, r1, a, w) {
      var d = r1 - r0;
      return '<path d="M' + pt(r0, a) +
        "C" + pt(r0 + d * 0.35, a - w) + " " + pt(r0 + d * 0.85, a - w * 0.55) + " " + pt(r1, a) +
        "C" + pt(r0 + d * 0.85, a + w * 0.55) + " " + pt(r0 + d * 0.35, a + w) + " " + pt(r0, a) + 'Z"/>';
    }

    function lobePath(r0, r1, a, w) {
      var top = r1 + (r1 - r0) * 0.12;
      return '<path d="M' + pt(r0, a - w) + "C" + pt(top, a - w) + " " + pt(top, a + w) + " " + pt(r0, a + w) + 'Z"/>';
    }

    // The outline band, Rin..R. Shapes start a little inside Rin so the
    // ring drawn next (its white circle) covers their bases.
    var OUTLINES = {
      // Lotus: a back row of petals peeking between the front ones, each
      // front petal with a smaller one inside.
      lotus: function (r0, r1, m) {
        var out = "";
        var w = Math.PI / m;
        var b = r0 * 0.9;
        for (var k = 0; k < m; k++) out += petalPath(b, r1 - (r1 - r0) * 0.18, (2 * k + 1) * w, w * 0.95);
        for (k = 0; k < m; k++) {
          var a = 2 * k * w;
          out += petalPath(b, r1, a, w * 1.05);
          out += petalPath(r0 + (r1 - r0) * 0.12, r1 - (r1 - r0) * 0.22, a, w * 0.5);
        }
        return out;
      },
      // Sun: long rays with a stripe inside, short rays between them.
      rays: function (r0, r1, m) {
        var out = "";
        var w = Math.PI / m;
        var b = r0 * 0.9;
        var tri = function (rb, tip, a, hw) {
          return '<path d="M' + pt(rb, a - hw) + "L" + pt(tip, a) + "L" + pt(rb, a + hw) + 'Z"/>';
        };
        for (var k = 0; k < m; k++) {
          out += tri(b, r0 + (r1 - r0) * 0.55, (2 * k + 1) * w, w * 0.8);
          out += tri(b, r1, 2 * k * w, w * 0.8);
          out += tri(r0 + (r1 - r0) * 0.12, r1 - (r1 - r0) * 0.3, 2 * k * w, w * 0.3);
        }
        return out;
      },
      // Scallops: big rounded lobes, a smaller lobe and a bead inside each.
      scallops: function (r0, r1, m) {
        var out = "";
        var w = Math.PI / m;
        // lobePath bulges past its r1, so this lobe's edge ends near R.
        var top = r1 + (r1 - r0) * 0.05;
        for (var k = 0; k < m; k++) {
          var a = 2 * k * w;
          out += lobePath(r0 * 0.9, top, a, w);
          out += lobePath(r0, r0 + (r1 - r0) * 0.5, a, w * 0.6);
          var rb = r0 + (r1 - r0) * 0.6;
          out += '<circle cx="' + f(rb * Math.cos(a)) + '" cy="' + f(rb * Math.sin(a)) + '" r="' + f(Math.min((r1 - r0) * 0.11, rb * w * 0.3)) + '"/>';
        }
        return out;
      },
      // Star: sharp points, a shorter star behind them, a stripe in each point.
      star: function (r0, r1, m) {
        var out = "";
        var w = Math.PI / m;
        var b = r0 * 0.9;
        var star = function (tip, shift) {
          var d = "";
          for (var k = 0; k < m; k++) {
            var a = 2 * k * w + shift;
            d += (k ? "L" : "M") + pt(b, a - w) + "L" + pt(tip, a);
          }
          return '<path d="' + d + 'Z"/>';
        };
        out += star(r0 + (r1 - r0) * 0.6, w);
        out += star(r1, 0);
        for (var k = 0; k < m; k++) {
          var a = 2 * k * w;
          out += '<path d="M' + pt(r0 + (r1 - r0) * 0.1, a) + "L" + pt(r0 + (r1 - r0) * 0.35, a - w * 0.3) + "L" +
            pt(r1 - (r1 - r0) * 0.25, a) + "L" + pt(r0 + (r1 - r0) * 0.35, a + w * 0.3) + 'Z"/>';
        }
        return out;
      },
      // Petals with a bead floating in each gap near the edge.
      buds: function (r0, r1, m) {
        var out = "";
        var w = Math.PI / m;
        var tip = r1 - (r1 - r0) * 0.1;
        for (var k = 0; k < m; k++) {
          var a = 2 * k * w;
          out += petalPath(r0 * 0.9, tip, a, w * 0.9);
          out += petalPath(r0 + (r1 - r0) * 0.15, tip - (r1 - r0) * 0.25, a, w * 0.4);
          var rb = r0 + (r1 - r0) * 0.62;
          var c = Math.min((r1 - r0) * 0.14, rb * w * 0.32);
          var x = f(rb * Math.cos(a + w)), y = f(rb * Math.sin(a + w));
          out += '<circle cx="' + x + '" cy="' + y + '" r="' + f(c) + '"/><circle cx="' + x + '" cy="' + y + '" r="' + f(c * 0.45) + '"/>';
        }
        return out;
      },
    };
    var outline = pick(Object.keys(OUTLINES));
    // Petals look best many and slim; points and rays fewer and bolder.
    var pointy = outline === "rays" || outline === "star";
    svg += OUTLINES[outline](Rin, R, pointy ? Math.max(base, 12) : base <= 10 ? base * 2 : base);

    var names = Object.keys(MOTIFS);
    var last = "";
    for (i = count - 1; i >= 0; i--) {
      var r0 = edges[i];
      var r1 = edges[i + 1];
      var rm = (r0 + r1) / 2;
      // Outer rings are longer, so they can hold more copies.
      var m = rm > 45 && rand() < 0.5 ? base * 2 : rm < 22 && base >= 12 ? base / 2 : base;
      var name;
      do {
        name = pick(names);
      } while (name === last);
      last = name;
      var off = rand() < 0.5 ? 0 : Math.PI / m;
      svg += circle(r1);
      // Sometimes a second, offset layer peeks out from behind.
      if ((name === "petals" || name === "lobes") && rand() < 0.4) {
        svg += MOTIFS[name](r0, r1 - (r1 - r0) * 0.2, m, off + Math.PI / m);
      }
      svg += MOTIFS[name](r0, r1, m, off);
    }

    // Centre: a disc with a small flower.
    svg += circle(centre);
    var cn = pick([5, 6, 8]);
    for (i = 0; i < cn; i++) svg += petalPath(centre * 0.25, centre * 0.9, (2 * Math.PI * i) / cn, Math.PI / cn);
    svg += circle(centre * 0.25);

    return '<g fill="#fff" stroke="#222" stroke-width="0.7" stroke-linejoin="round">' + svg + "</g>";
  }

  // --- Sudoku ---
  //
  // {{sudoku 483920 medium 4}}: seed, level (easy / medium / hard) and how
  // many puzzles share the page (1, 2, 4 or 6). Like the mandala, the seed
  // makes the same line always produce the same puzzles. Every puzzle has
  // exactly one solution. The levels differ in what it takes to solve:
  //   easy   - ~38 givens; "only one digit fits this cell" all the way;
  //   medium - ~30 givens; also "this digit fits only one cell in a row,
  //            column or box";
  //   hard   - as few givens as uniqueness allows, and those two rules
  //            alone are not enough.

  var SUDOKU_LEVELS = { easy: 38, medium: 30, hard: 0 };
  var SUDOKU_COUNTS = [1, 2, 4, 6];
  var SUDOKU_LAYOUT = { 1: [1, 1], 2: [1, 2], 4: [2, 2], 6: [2, 3] }; // columns, rows

  function shuffled(list, rand) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  // A random full grid: the classic pattern, with rows shuffled within
  // bands, bands shuffled, the same for columns, and the digits relabelled.
  function sudokuSolution(rand) {
    var order = function () {
      var out = [];
      shuffled([0, 1, 2], rand).forEach(function (band) {
        shuffled([0, 1, 2], rand).forEach(function (r) {
          out.push(band * 3 + r);
        });
      });
      return out;
    };
    var rows = order();
    var cols = order();
    var digits = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], rand);
    var grid = [];
    for (var r = 0; r < 9; r++) {
      for (var c = 0; c < 9; c++) {
        grid.push(digits[(3 * (rows[r] % 3) + Math.floor(rows[r] / 3) + cols[c]) % 9]);
      }
    }
    return grid;
  }

  var SUDOKU_UNITS = (function () {
    var units = [];
    for (var i = 0; i < 9; i++) {
      var row = [];
      var col = [];
      var box = [];
      for (var j = 0; j < 9; j++) {
        row.push(i * 9 + j);
        col.push(j * 9 + i);
        box.push((Math.floor(i / 3) * 3 + Math.floor(j / 3)) * 9 + (i % 3) * 3 + (j % 3));
      }
      units.push(row, col, box);
    }
    return units;
  })();

  // Bit mask of the digits that can still go in cell i (bit d = digit d).
  function sudokuCandidates(grid, i) {
    var r = Math.floor(i / 9);
    var c = i % 9;
    var used = 0;
    for (var k = 0; k < 9; k++) {
      used |= 1 << grid[r * 9 + k];
      used |= 1 << grid[k * 9 + c];
    }
    var br = r - (r % 3);
    var bc = c - (c % 3);
    for (var dr = 0; dr < 3; dr++) {
      for (var dc = 0; dc < 3; dc++) used |= 1 << grid[(br + dr) * 9 + bc + dc];
    }
    return ~used & 0x3fe;
  }

  function bitCount(m) {
    var n = 0;
    for (; m; m &= m - 1) n++;
    return n;
  }

  // Number of solutions, stopping at `limit`.
  function sudokuCount(grid, limit) {
    var best = -1;
    var bestMask = 0;
    var bestN = 10;
    for (var i = 0; i < 81; i++) {
      if (grid[i]) continue;
      var m = sudokuCandidates(grid, i);
      var n = bitCount(m);
      if (n < bestN) {
        best = i;
        bestMask = m;
        bestN = n;
        if (n < 2) break;
      }
    }
    if (best === -1) return 1;
    var count = 0;
    for (var d = 1; d <= 9 && count < limit; d++) {
      if (!(bestMask & (1 << d))) continue;
      grid[best] = d;
      count += sudokuCount(grid, limit - count);
    }
    grid[best] = 0;
    return count;
  }

  // Solves with naked singles (and, if `hidden`, hidden singles) only;
  // true if that fills the whole grid.
  function sudokuSinglesSolve(puzzle, hidden) {
    var grid = puzzle.slice();
    var progress = true;
    while (progress) {
      progress = false;
      for (var i = 0; i < 81; i++) {
        if (grid[i]) continue;
        var m = sudokuCandidates(grid, i);
        if (!m) return false;
        if (bitCount(m) === 1) {
          grid[i] = Math.log2(m);
          progress = true;
        }
      }
      if (progress || !hidden) continue;
      for (var u = 0; u < SUDOKU_UNITS.length && !progress; u++) {
        for (var d = 1; d <= 9 && !progress; d++) {
          var spot = -1;
          var spots = 0;
          var unit = SUDOKU_UNITS[u];
          for (var k = 0; k < 9; k++) {
            if (grid[unit[k]] === d) {
              spots = -1;
              break;
            }
            if (!grid[unit[k]] && sudokuCandidates(grid, unit[k]) & (1 << d)) {
              spot = unit[k];
              spots++;
            }
          }
          if (spots === 1) {
            grid[spot] = d;
            progress = true;
          }
        }
      }
    }
    return grid.indexOf(0) === -1;
  }

  // Takes givens away (in symmetric pairs) while the puzzle keeps a unique
  // solution and stays solvable with the level's techniques.
  function sudokuPuzzle(rand, level) {
    var target = SUDOKU_LEVELS[level];
    var solution = sudokuSolution(rand);
    var puzzle = solution.slice();
    var clues = 81;
    var cells = shuffled(Array.apply(null, Array(41)).map(function (_, i) { return i; }), rand);
    for (var k = 0; k < cells.length && clues > target; k++) {
      var a = cells[k];
      var b = 80 - a;
      var saved = [puzzle[a], puzzle[b]];
      puzzle[a] = 0;
      puzzle[b] = 0;
      var ok = sudokuCount(puzzle.slice(), 2) === 1 &&
        (level === "hard" || sudokuSinglesSolve(puzzle, level === "medium"));
      if (ok) {
        clues -= a === b ? 1 : 2;
      } else {
        puzzle[a] = saved[0];
        puzzle[b] = saved[1];
      }
    }
    // Hard: then single cells too, giving up symmetry for fewer givens.
    if (level === "hard") {
      shuffled(Array.apply(null, Array(81)).map(function (_, i) { return i; }), rand).forEach(function (i) {
        if (!puzzle[i]) return;
        var d = puzzle[i];
        puzzle[i] = 0;
        if (sudokuCount(puzzle.slice(), 2) !== 1) puzzle[i] = d;
      });
    }
    return puzzle;
  }

  var sudokuCache = {};

  function sudokuFor(seed, level) {
    var key = seed + " " + level;
    if (!sudokuCache[key]) {
      var rand = seededRandom(key);
      var puzzle = sudokuPuzzle(rand, level);
      // A "hard" puzzle that the simple rules can still crack is redrawn
      // (a few tries; random removal usually gets there).
      for (var t = 0; level === "hard" && t < 20 && sudokuSinglesSolve(puzzle, true); t++) {
        puzzle = sudokuPuzzle(rand, level);
      }
      sudokuCache[key] = puzzle;
    }
    return sudokuCache[key];
  }

  var SUDOKU_TEXT = {
    ru: { title: "Судоку", easy: "лёгкий", medium: "средний", hard: "сложный" },
    en: { title: "Sudoku", easy: "easy", medium: "medium", hard: "hard" },
    eo: { title: "Sudoko", easy: "facila", medium: "meza", hard: "malfacila" },
  };

  function parseSudokuArgs(arg) {
    var opts = { seed: "1", level: "medium", count: 1 };
    var seedSet = false;
    (arg || "").split(/\s+/).filter(Boolean).forEach(function (w) {
      var lw = w.toLowerCase();
      if (SUDOKU_LEVELS.hasOwnProperty(lw)) opts.level = lw;
      else if (/^\d$/.test(w) && SUDOKU_COUNTS.indexOf(+w) !== -1) opts.count = +w;
      if (!seedSet) {
        opts.seed = w;
        seedSet = true;
      }
    });
    return opts;
  }

  // All the page's puzzles in one SVG (90 units per grid), so they scale
  // together to whatever room the page has.
  function renderSudoku(arg) {
    var opts = parseSudokuArgs(arg);
    var txt = (SUDOKU_TEXT[uiLang()] || SUDOKU_TEXT.en);
    var layout = SUDOKU_LAYOUT[opts.count];
    var gap = 9;
    var size = 90;
    var svg = "";
    for (var n = 0; n < opts.count; n++) {
      var puzzle = sudokuFor(opts.seed + (n ? "-" + (n + 1) : ""), opts.level);
      var ox = (n % layout[0]) * (size + gap);
      var oy = Math.floor(n / layout[0]) * (size + gap);
      var g = '<g transform="translate(' + ox + " " + oy + ')">';
      for (var i = 0; i < 81; i++) {
        if (!puzzle[i]) continue;
        g += '<text x="' + ((i % 9) * 10 + 5) + '" y="' + (Math.floor(i / 9) * 10 + 5) + '">' + puzzle[i] + "</text>";
      }
      var thin = "";
      var thick = "";
      for (var k = 1; k < 9; k++) {
        var line = '<path d="M' + k * 10 + " 0V90M0 " + k * 10 + 'H90"/>';
        if (k % 3) thin += line;
        else thick += line;
      }
      g += '<g class="sudoku-thin">' + thin + '</g><g class="sudoku-thick">' + thick +
        '<rect width="90" height="90" fill="none"/></g>';
      if (opts.count > 1) g += '<text class="sudoku-num" x="0" y="-2">' + (n + 1) + "</text>";
      svg += g + "</g>";
    }
    var top = opts.count > 1 ? 5 : 1;
    var w = layout[0] * size + (layout[0] - 1) * gap;
    var h = layout[1] * size + (layout[1] - 1) * gap;
    return presetBlock(
      "sudoku",
      '<div class="sudoku-title">' + txt.title + " · " + txt[opts.level] + " · " + escapeHtml(opts.seed) + "</div>" +
        '<svg class="preset-svg" xmlns="http://www.w3.org/2000/svg" viewBox="-1 ' + -top + " " + (w + 2) + " " + (h + top + 1) +
        '" preserveAspectRatio="xMidYMin meet">' + svg + "</svg>"
    );
  }

  // --- Challenge tracker: N hours or N days, 100 cells to a page ---
  //
  // {{hours 2026-11-25 14:30 squares marks hints}}
  // {{days 365 2026-11-25 circles marks}}
  // {{days 365 2026-11-25 circles marks part 2}}
  // Words after the name go in any order:
  //   N                  how long: N hours or N days (default 100). More
  //                      than 110 continues on the next pages in reading
  //                      order, 140 cells each and no title; those pages hold the same
  //                      line plus "part 2", "part 3", ... (applyTracker
  //                      writes them all)
  //   part K             this page is the challenge's K-th page
  //   date [+ time]      the start (days ignore the time); without a date
  //                      the Start/End fields print blank, to fill by hand
  //   squares | circles  cell shape (default squares)
  //   marks              hours: mark the cell each midnight falls in, with
  //                      the new day's date; days: mark each 1st of the
  //                      month, with the month's short name
  //   hints              in every cell, the moment to shade it in: for
  //                      hours the time that hour ends (15:30, 16:30, ...),
  //                      for days the day itself (25, 26, ...)
  //   done N             the first N cells come pre-shaded in grey (the
  //                      hints show through): for carrying a challenge
  //                      over from an earlier booklet
  // hours: End = start + N real hours (so across a DST change the
  //        wall-clock end shifts by an hour, which is correct).
  // days:  day 1 is the start date, End is day N (start + N-1 days).
  // Either way the last cell's hint is the End.

  // The first page has the title and Start/End above up to 11 rows of
  // cells; the pages after it are only the grid, 14 rows (as many as fit
  // with the page number shown). The default length stays 100.
  var TRACKER_DEFAULT = 100;
  var TRACKER_PAGE = 110;
  var TRACKER_MORE = 140;
  var TRACKER_MAX = TRACKER_PAGE + 15 * TRACKER_MORE; // all 16 pages

  var TRACKER_TEXT = {
    ru: { start: "Начало", end: "Конец", title: "Челлендж", hours: ["час", "часа", "часов"], days: ["день", "дня", "дней"] },
    en: { start: "Start", end: "End", title: "Challenge", hours: ["hour", "hours", "hours"], days: ["day", "days", "days"] },
    eo: { start: "Komenco", end: "Fino", title: "Defio", hours: ["horo", "horoj", "horoj"], days: ["tago", "tagoj", "tagoj"] },
  };

  function trackerText() {
    return TRACKER_TEXT[uiLang().slice(0, 2).toLowerCase()] || TRACKER_TEXT.en;
  }

  // "365 дней", "1 hour", "21 tagoj": forms are [one, few, many]; few/many
  // only differ in Russian (2-4 vs 5-20).
  function countWord(n, forms) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return n + " " + forms[0];
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return n + " " + forms[1];
    return n + " " + forms[2];
  }

  function parseTrackerArgs(arg) {
    var opts = { start: null, shape: "squares", marks: false, hints: false, done: 0, length: TRACKER_DEFAULT, part: 1 };
    var date = null;
    var time = [0, 0];
    var toks = (arg || "").split(/\s+/);
    toks.forEach(function (tok, k) {
      var lw = tok.toLowerCase();
      if ((lw === "done" || lw === "part") && /^\d+$/.test(toks[k + 1] || "")) {
        opts[lw] = +toks[k + 1];
        toks[k + 1] = "";
        return;
      }
      var d = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(tok);
      var t = /^(\d{1,2}):(\d{2})$/.exec(tok);
      var word = lw;
      if (d) date = [+d[1], +d[2] - 1, +d[3]];
      else if (t) time = [+t[1], +t[2]];
      else if (/^\d+$/.test(tok)) opts.length = Math.min(Math.max(+tok, 1), TRACKER_MAX);
      else if (word === "circles" || word === "squares") opts.shape = word;
      else if (word === "marks") opts.marks = true;
      else if (word === "hints") opts.hints = true;
    });
    opts.done = Math.min(opts.done, opts.length);
    opts.part = Math.min(Math.max(opts.part, 1), trackerPages(opts.length));
    if (date) {
      var start = new Date(date[0], date[1], date[2], time[0], time[1]);
      if (!isNaN(start.getTime())) opts.start = start;
    }
    return opts;
  }

  function formatDate(d) {
    var wd = dateFmt(uiLang(), { weekday: "short" }).format(d);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " (" + wd + ")";
  }

  function formatDateTime(d) {
    var wd = dateFmt(uiLang(), { weekday: "short" }).format(d);
    return (
      d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) +
      " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + " (" + wd + ")"
    );
  }

  function trackerPages(length) {
    return length <= TRACKER_PAGE ? 1 : 1 + Math.ceil((length - TRACKER_PAGE) / TRACKER_MORE);
  }

  // The index of the first cell on part K of a challenge.
  function trackerPartStart(part) {
    return part === 1 ? 0 : TRACKER_PAGE + (part - 2) * TRACKER_MORE;
  }

  // What differs between the two trackers: the start, the end, the format,
  // each cell's hint (lines of text) and which cells get a mark (returns
  // the mark's label, or null).
  var TRACKER_UNITS = {
    hours: {
      start: function (s) {
        return s;
      },
      end: function (s, n) {
        return new Date(s.getTime() + n * 3600e3);
      },
      format: formatDateTime,
      // The time cell i's hour is done, as two rows: "11" over "23".
      hint: function (s, i) {
        var t = new Date(s.getTime() + (i + 1) * 3600e3);
        return [pad2(t.getHours()), pad2(t.getMinutes())];
      },
      // Cell i covers [start + i h, start + (i+1) h): the midnight in it.
      mark: function (s, i) {
        var from = new Date(s.getTime() + i * 3600e3);
        var to = new Date(s.getTime() + (i + 1) * 3600e3);
        var m = new Date(from.getFullYear(), from.getMonth(), from.getDate());
        if (m < from) m = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1);
        return m < to ? String(m.getDate()) : null;
      },
    },
    days: {
      start: function (s) {
        return new Date(s.getFullYear(), s.getMonth(), s.getDate());
      },
      end: function (s, n) {
        return new Date(s.getFullYear(), s.getMonth(), s.getDate() + n - 1);
      },
      format: formatDate,
      // Cell i is day start + i: its day of the month.
      hint: function (s, i) {
        return [String(new Date(s.getFullYear(), s.getMonth(), s.getDate() + i).getDate())];
      },
      // Cell i is day start + i: marked when it's the 1st of a month.
      mark: function (s, i) {
        var d = new Date(s.getFullYear(), s.getMonth(), s.getDate() + i);
        if (d.getDate() !== 1) return null;
        return dateFmt(uiLang(), { month: "short" }).format(d).replace(/\.$/, "");
      },
    },
  };

  function textAt(cls, x, y, text) {
    return '<text class="' + cls + '" x="' + x + '" y="' + y + '">' + escapeHtml(text) + "</text>";
  }

  function renderTracker(unitName, arg) {
    var unit = TRACKER_UNITS[unitName];
    var o = parseTrackerArgs(arg);
    var txt = trackerText();
    var start = o.start ? unit.start(o.start) : null;
    var end = start ? unit.end(start, o.length) : null;
    var first = trackerPartStart(o.part);
    var count = Math.min(o.part === 1 ? TRACKER_PAGE : TRACKER_MORE, o.length - first);

    function field(label, date) {
      return (
        '<div class="tracker-field"><span class="tracker-label">' + escapeHtml(label) + "</span>" +
        (date
          ? '<span class="tracker-value">' + escapeHtml(unit.format(date)) + "</span>"
          : '<span class="tracker-blank"></span>') +
        "</div>"
      );
    }

    // Drawn in ~mm viewBox units: 10 x 10 cells of 6.
    var S = 6;
    var circles = o.shape === "circles";
    var cells = "";
    var marks = "";
    var done = "";
    for (var j = 0; j < count; j++) {
      var i = first + j; // the cell's number in the whole challenge
      var x = (j % 10) * S;
      var y = Math.floor(j / 10) * S;
      var mark = o.marks && start ? unit.mark(start, i) : null;
      if (circles) {
        cells += '<circle cx="' + (x + S / 2) + '" cy="' + (y + S / 2) + '" r="2.45"' +
          (mark ? ' class="tracker-mark-outline"' : "") + "/>";
      } else {
        cells += '<rect x="' + x + '" y="' + y + '" width="' + S + '" height="' + S + '"/>';
        if (mark) {
          marks += '<line class="tracker-mark-line" x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y + S) + '"/>';
        }
      }
      if (i < o.done) {
        done += circles
          ? '<circle cx="' + (x + S / 2) + '" cy="' + (y + S / 2) + '" r="2.45"/>'
          : '<rect x="' + x + '" y="' + y + '" width="' + S + '" height="' + S + '"/>';
      }
      var hint = o.hints && start ? unit.hint(start, i) : null;
      var cx = x + S / 2;
      if (hint && mark && circles) {
        // No room for a corner label in a circle: the mark takes the top
        // row and the hint squeezes into one row below it.
        marks += textAt("tracker-mark tracker-mark-mid", cx, y + 2.8, mark);
        marks += textAt("tracker-hint tracker-hint-tight", cx, y + 4.5, hint.join(":"));
      } else {
        if (hint) {
          // Squares sit a bit lower, clear of the corner mark label.
          var base = circles ? 0 : 0.25;
          var rows = hint.length === 2 ? [y + 2.75 + base, y + 4.45 + base] : [y + 3.6 + base];
          for (var r = 0; r < hint.length; r++) marks += textAt("tracker-hint", cx, rows[r], hint[r]);
        }
        if (mark) {
          marks += circles
            ? textAt("tracker-mark tracker-mark-mid", cx, y + S / 2 + 0.5, mark)
            : textAt("tracker-mark", x + 0.7, y + 1.7, mark);
        }
      }
    }

    // A challenge over several pages lines its grids up: every page frames a
    // full grid (11 rows on the first page, 14 after it) set at the bottom
    // of the page, so all of them end on the same line and a short last
    // page starts as high as the others. One page: only its own rows, at
    // the top.
    var multi = o.length > TRACKER_PAGE;
    var gridH = (multi ? (o.part === 1 ? TRACKER_PAGE : TRACKER_MORE) / 10 : Math.ceil(count / 10)) * S;
    // Only the first page has the title and Start/End.
    var head = o.part > 1 ? "" :
      '<div class="tracker-title">' + escapeHtml(txt.title + ": " + countWord(o.length, txt[unitName])) + "</div>" +
      '<div class="tracker-fields">' + field(txt.start, start) + field(txt.end, end) + "</div>";
    return presetBlock(
      "tracker",
      head +
        '<svg class="tracker-grid" xmlns="http://www.w3.org/2000/svg" viewBox="-0.3 -0.3 60.6 ' + (gridH + 0.6) + '"' +
        ' preserveAspectRatio="xMidY' + (multi ? "Max" : "Min") + ' meet"><g class="tracker-cells">' + cells + "</g>" + marks +
        (done ? '<g class="tracker-done">' + done + "</g>" : "") + "</svg>"
    );
  }

  // Yatzy score sheet (Scandinavian rules): {{yatzy N}}, N = 1-6 player
  // columns. Each row says how it scores, in small grey print.
  var YATZY_ROWS = {
    ru: [
      ["Единицы", "сумма 1"], ["Двойки", "сумма 2"], ["Тройки", "сумма 3"],
      ["Четвёрки", "сумма 4"], ["Пятёрки", "сумма 5"], ["Шестёрки", "сумма 6"],
      ["Сумма", "", "sum"], ["Бонус", "63+ → 50", "sum"],
      ["Пара", "2 одинак."], ["Две пары", "2 + 2"], ["Тройка", "3 одинак."],
      ["Каре", "4 одинак."], ["Малый стрит", "1–5 = 15"], ["Большой стрит", "2–6 = 20"],
      ["Фулл-хаус", "3 + 2"], ["Шанс", "все кубики"], ["Yatzy", "5 одинак. = 50"],
      ["Итого", "", "total"],
    ],
    en: [
      ["Ones", "sum of 1s"], ["Twos", "sum of 2s"], ["Threes", "sum of 3s"],
      ["Fours", "sum of 4s"], ["Fives", "sum of 5s"], ["Sixes", "sum of 6s"],
      ["Sum", "", "sum"], ["Bonus", "63+ → 50", "sum"],
      ["One pair", "2 alike"], ["Two pairs", "2 + 2"], ["Three of a kind", "3 alike"],
      ["Four of a kind", "4 alike"], ["Small straight", "1–5 = 15"], ["Large straight", "2–6 = 20"],
      ["Full house", "3 + 2"], ["Chance", "all dice"], ["Yatzy", "5 alike = 50"],
      ["Total", "", "total"],
    ],
    eo: [
      ["Unuoj", "sumo de 1"], ["Duoj", "sumo de 2"], ["Trioj", "sumo de 3"],
      ["Kvaroj", "sumo de 4"], ["Kvinoj", "sumo de 5"], ["Sesoj", "sumo de 6"],
      ["Sumo", "", "sum"], ["Premio", "63+ → 50", "sum"],
      ["Paro", "2 samaj"], ["Du paroj", "2 + 2"], ["Triopo", "3 samaj"],
      ["Kvaropo", "4 samaj"], ["Malgranda vico", "1–5 = 15"], ["Granda vico", "2–6 = 20"],
      ["Plena domo", "3 + 2"], ["Ŝanco", "ĉiuj kuboj"], ["Yatzy", "5 samaj = 50"],
      ["Entute", "", "total"],
    ],
  };

  function parseYatzyPlayers(arg) {
    var n = parseInt(arg, 10);
    return n >= 1 && n <= 6 ? n : 4;
  }

  function renderYatzy(arg) {
    var players = parseYatzyPlayers(arg);
    var lang = YATZY_ROWS[uiLang()] ? uiLang() : "en";
    var blank = "";
    for (var p = 0; p < players; p++) blank += "<td></td>";
    var html = '<table class="yatzy-table"><colgroup><col class="yatzy-label-col">' +
      new Array(players + 1).join("<col>") + '</colgroup><tr class="yatzy-names"><th>' +
      ({ ru: "Игрок", eo: "Ludanto" }[lang] || "Player") + "</th>" + blank.replace(/td>/g, "th>") + "</tr>";
    YATZY_ROWS[lang].forEach(function (r) {
      html += '<tr' + (r[2] ? ' class="yatzy-' + r[2] + '"' : "") + "><th>" + escapeHtml(r[0]) +
        (r[1] ? '<span class="yatzy-hint">' + escapeHtml(r[1]) + "</span>" : "") + "</th>" + blank + "</tr>";
    });
    return presetBlock("yatzy", '<div class="yatzy-title">Yatzy</div>' + html + "</table>");
  }

  // Words for the newer presets, per site language (English fallback).
  function words(table) {
    return table[uiLang()] || table.en;
  }

  // --- Isometric and hex grids: like the other rulings, plain vector
  // lines (no <pattern>), drawn in a nested SVG whose user unit is 1 mm and
  // which covers the largest page (75 x 105 mm); the outer SVG clips it.
  function mmSvg(inner) {
    return rulingSvg('<svg width="75mm" height="105mm" viewBox="0 0 75 105" overflow="visible">' + inner + "</svg>");
  }

  // Triangles with the given side (6 mm by default): vertical lines plus
  // two families at +/-30 deg.
  function renderIso(arg) {
    var a = paperStep("iso", arg);
    var dx = a * Math.sqrt(3) / 2;
    var rise = 75 * Math.tan(Math.PI / 6);
    var d = "";
    for (var x = 0; x <= 75; x += dx) d += "M" + x.toFixed(2) + " 0V105";
    for (var c = -rise; c <= 105 + rise; c += a) {
      d += "M0 " + c.toFixed(2) + "L75 " + (c + rise).toFixed(2);
      d += "M0 " + c.toFixed(2) + "L75 " + (c - rise).toFixed(2);
    }
    return presetBlock("iso", mmSvg('<path d="' + d + '" fill="none" stroke="' + RULE_COLOR + '" stroke-width="0.2"/>'));
  }

  // The corners of the same triangles, as dots.
  function renderIsoDots(arg) {
    var a = paperStep("isodots", arg);
    var dx = a * Math.sqrt(3) / 2;
    var dots = "";
    for (var col = 0; col * dx <= 75; col++) {
      for (var y = col % 2 ? a / 2 : 0; y <= 105; y += a) {
        dots += '<circle cx="' + (col * dx).toFixed(2) + '" cy="' + y.toFixed(2) + '" r="0.35"/>';
      }
    }
    return presetBlock("isodots", mmSvg('<g fill="#8a8a8a">' + dots + "</g>"));
  }

  // Honeycomb: pointy-top hexagons; the step is a cell's width (7 mm by
  // default).
  function renderHex(arg) {
    var w = paperStep("hex", arg);
    var r = w / Math.sqrt(3);
    var d = "";
    for (var row = 0; row * 1.5 * r <= 105 + r; row++) {
      for (var col = -1; col * w <= 75 + w; col++) {
        var cx = col * w + (row % 2 ? w / 2 : 0);
        var cy = row * 1.5 * r;
        for (var k = 0; k < 6; k++) {
          var ang = Math.PI / 180 * (60 * k - 90);
          d += (k ? "L" : "M") + (cx + r * Math.cos(ang)).toFixed(2) + " " + (cy + r * Math.sin(ang)).toFixed(2);
        }
        d += "Z";
      }
    }
    return presetBlock("hex", mmSvg('<path d="' + d + '" fill="none" stroke="' + RULE_COLOR + '" stroke-width="0.2"/>'));
  }

  // --- Eisenhower matrix: urgent / important, four boxes to write in.
  var EISENHOWER_TEXT = {
    en: { title: "Eisenhower matrix", urgent: "Urgent", notUrgent: "Not urgent", important: "Important",
      notImportant: "Not important", q: ["Do now", "Schedule", "Delegate", "Drop"] },
    ru: { title: "Матрица Эйзенхауэра", urgent: "Срочно", notUrgent: "Не срочно", important: "Важно",
      notImportant: "Не важно", q: ["Сделать сейчас", "Запланировать", "Поручить другим", "Отказаться"] },
    eo: { title: "Matrico de Eisenhower", urgent: "Urĝa", notUrgent: "Ne urĝa", important: "Grava",
      notImportant: "Ne grava", q: ["Fari tuj", "Plani", "Delegi", "Forlasi"] },
  };

  function renderEisenhower() {
    var w = words(EISENHOWER_TEXT);
    var q = function (i) {
      return '<div class="eis-q eis-q' + (i + 1) + '"><div class="eis-q-title">' + escapeHtml(w.q[i]) + "</div></div>";
    };
    return presetBlock("eisenhower",
      '<div class="eis-title">' + escapeHtml(w.title) + "</div>" +
      '<div class="eis-grid"><div></div>' +
      '<div class="eis-axis">' + escapeHtml(w.urgent) + '</div><div class="eis-axis">' + escapeHtml(w.notUrgent) + "</div>" +
      '<div class="eis-axis eis-side"><span>' + escapeHtml(w.important) + "</span></div>" + q(0) + q(1) +
      '<div class="eis-axis eis-side"><span>' + escapeHtml(w.notImportant) + "</span></div>" + q(2) + q(3) +
      "</div>");
  }

  // --- Decision: what is being decided (written on the line, or given as
  // {{decision Move to Berlin}}), then pros and cons side by side.
  var DECISION_TEXT = {
    en: { decision: "Decision", pros: "Pros", cons: "Cons" },
    ru: { decision: "Решение", pros: "Плюсы", cons: "Минусы" },
    eo: { decision: "Decido", pros: "Por", cons: "Kontraŭ" },
  };

  function renderDecision(arg) {
    var w = words(DECISION_TEXT);
    var topic = (arg || "").trim();
    var lines = new Array(16).join('<div class="jr-line"></div>');
    var column = function (label, cls) {
      return '<div class="dec-col ' + cls + '"><div class="dec-head">' + escapeHtml(label) + '</div><div class="jr-lines">' + lines + "</div></div>";
    };
    return presetBlock("decision",
      (topic
        ? '<div class="dec-topic">' + inlineMd(escapeHtml(topic)) + "</div>"
        : '<div class="jr-date dec-blank-topic"><b>' + escapeHtml(w.decision) + '</b><span class="jr-blank"></span></div>') +
      '<div class="dec-cols">' + column("+ " + w.pros, "dec-pros") + column("− " + w.cons, "dec-cons") + "</div>");
  }

  // A count from a preset line, if it's one of the allowed values.
  function countArg(arg, allowed, def) {
    var n = parseInt(arg, 10);
    return allowed.indexOf(n) !== -1 ? n : def;
  }

  // --- Music staff paper: {{staff 8}}, 6-12 five-line staves spread over
  // the page, with a bar line at each end.
  var STAFF_COUNTS = [6, 8, 10, 12];

  function renderStaff(arg) {
    var n = countArg(arg, STAFF_COUNTS, 8);
    var gap = n >= 12 ? 1.3 : 1.5;
    var h = +(gap * 4 + 0.2).toFixed(2);
    var lines = "";
    for (var i = 0; i < 5; i++) lines += hLine(+(0.1 + i * gap).toFixed(2));
    lines += '<line x1="0.1mm" x2="0.1mm" y1="0" y2="100%"/><line x1="99.8%" x2="99.8%" y1="0" y2="100%"/>';
    var svg = '<svg class="staff-svg" xmlns="http://www.w3.org/2000/svg" width="100%" height="' + h + 'mm">' +
      '<g stroke="#555" stroke-width="0.2mm">' + lines + "</g></svg>";
    return presetBlock("staff", new Array(n + 1).join('<div class="staff-row">' + svg + "</div>"));
  }

  // --- Cornell notes: a title with a date line, the subject, details
  // beside key points, and a summary at the bottom, each in a box of
  // ruled rows. {{cornell Photosynthesis}} prints the subject.
  var CORNELL_TEXT = {
    en: { title: "Cornell notes", subject: "Subject", details: "Details", keys: "Key points", summary: "Summary" },
    ru: { title: "Конспект Корнелла", subject: "Тема", details: "Заметки", keys: "Главное", summary: "Итог" },
    eo: { title: "Notoj de Cornell", subject: "Temo", details: "Detaloj", keys: "Ĉefaj punktoj", summary: "Resumo" },
  };

  // The title shrinks to stay on one line beside the date (Russian is long).
  function renderCornell(arg) {
    var w = words(CORNELL_TEXT);
    var topic = (arg || "").trim();
    // A box: its label row, then `n` empty rows (the first may hold text).
    var box = function (cls, label, n, first) {
      var rows = '<div class="cn-row"><span class="cn-label">' + escapeHtml(label) + "</span></div>";
      for (var i = 0; i < n; i++) rows += '<div class="cn-row">' + (i === 0 && first ? first : "") + "</div>";
      return '<div class="cn-box ' + cls + '">' + rows + "</div>";
    };
    return presetBlock("cornell",
      '<div class="cn-top"><div class="cn-title" style="font-size:' + Math.min(5, 56 / w.title.length).toFixed(2) + 'mm">' + escapeHtml(w.title) + '</div><div class="cn-date"><span>/</span><span>/</span></div></div>' +
      box("cn-subject", w.subject, 1, topic ? '<span class="cn-topic">' + inlineMd(escapeHtml(topic)) + "</span>" : "") +
      '<div class="cn-main">' + box("cn-details", w.details, 12) + box("cn-keys", w.keys, 12) + "</div>" +
      box("cn-summary", w.summary, 3));
  }

  // --- Storyboard: {{storyboard 3}}, numbered frames with two lines under
  // each for what happens; 2-3 in a column, 4 or 6 in two columns.
  var STORYBOARD_COUNTS = [2, 3, 4, 6];

  function renderStoryboard(arg) {
    var n = countArg(arg, STORYBOARD_COUNTS, 3);
    var cols = n >= 4 ? 2 : 1;
    var panels = "";
    for (var i = 1; i <= n; i++) {
      panels += '<div class="sb-panel"><div class="sb-frame"><span class="sb-num">' + i + "</span></div>" +
        '<div class="sb-line"></div><div class="sb-line"></div></div>';
    }
    return presetBlock("storyboard sb-cols-" + cols,
      '<div class="sb-grid" style="grid-template-rows:repeat(' + n / cols + ',1fr)">' + panels + "</div>");
  }

  // --- Journal: a gratitude page for one day.
  var JOURNAL_TEXT = {
    en: { gratitude: "Gratitude journal", date: "Date", thanks: "I'm grateful for:", best: "Best moment of the day:", mood: "Mood:" },
    ru: { gratitude: "Дневник благодарности", date: "Дата", thanks: "Я благодарю за:", best: "Лучший момент дня:", mood: "Настроение:" },
    eo: { gratitude: "Taglibro de dankemo", date: "Dato", thanks: "Mi dankas pro:", best: "Plej bona momento de la tago:", mood: "Humoro:" },
  };

  // Five faces from a big smile (0) to a frown (4), to circle one.
  function moodFaces() {
    var svg = "";
    for (var i = 0; i < 5; i++) {
      var cx = 5 + i * 11;
      var bend = [2.2, 1.1, 0, -1.1, -2.2][i];
      var my = 6.4 - bend / 2;
      svg += '<circle cx="' + cx + '" cy="5" r="4.2"/>' +
        '<circle cx="' + (cx - 1.5) + '" cy="3.8" r="0.45" class="mood-eye"/><circle cx="' + (cx + 1.5) + '" cy="3.8" r="0.45" class="mood-eye"/>' +
        '<path d="M' + (cx - 2) + " " + my + "Q" + cx + " " + (my + bend) + " " + (cx + 2) + " " + my + '"/>';
    }
    return '<svg class="mood-faces" viewBox="0 0 55 10" xmlns="http://www.w3.org/2000/svg">' + svg + "</svg>";
  }

  function renderGratitude() {
    var w = words(JOURNAL_TEXT);
    var lines = function (n, numbered) {
      var out = "";
      for (var i = 0; i < n; i++) out += '<div class="jr-line">' + (numbered ? (i + 1) + "." : "") + "</div>";
      return out;
    };
    return presetBlock("journal",
      '<div class="jr-title">' + escapeHtml(w.gratitude) + "</div>" +
      '<div class="jr-date">' + escapeHtml(w.date) + '<span class="jr-blank"></span></div>' +
      '<div class="jr-label">' + escapeHtml(w.thanks) + '</div><div class="jr-lines">' + lines(3, true) + "</div>" +
      '<div class="jr-label">' + escapeHtml(w.best) + '</div><div class="jr-lines">' + lines(2, false) + "</div>" +
      '<div class="jr-label">' + escapeHtml(w.mood) + "</div>" + moodFaces());
  }

  // --- Maze from a seed: {{maze 483920}}. A depth-first "recursive
  // backtracker" carves a perfect maze (exactly one path between any two
  // cells); the way in is at the top left, the way out at the bottom right.
  // There's one size, the large one: smaller mazes were too easy. Older
  // pages may still say "small" or "medium"; those words are ignored.
  var MAZE_COLS = 15;
  var MAZE_ROWS = 21;
  var MAZE_OLD_SIZES = ["small", "medium", "large"];
  var MAZE_TEXT = { en: "Maze", ru: "Лабиринт", eo: "Labirinto" };

  function parseMazeArgs(arg) {
    var opts = { seed: "1" };
    var seedSet = false;
    (arg || "").split(/\s+/).filter(Boolean).forEach(function (word) {
      var lw = word.toLowerCase();
      if (MAZE_OLD_SIZES.indexOf(lw) !== -1) return;
      if (!seedSet) {
        opts.seed = word;
        seedSet = true;
      }
    });
    return opts;
  }

  function renderMaze(arg) {
    var opts = parseMazeArgs(arg);
    var cols = MAZE_COLS;
    var rows = MAZE_ROWS;
    // "-large" keeps the mazes the same as when large was one of three sizes.
    var d = mazePath(seededRandom("maze-" + opts.seed + "-large"), cols, rows, 10);
    return presetBlock("maze",
      '<div class="maze-title">' + escapeHtml(words(MAZE_TEXT)) + " · " + escapeHtml(opts.seed) + "</div>" +
      '<svg class="preset-svg" xmlns="http://www.w3.org/2000/svg" viewBox="-1.5 -1.5 ' + (cols * 10 + 3) + " " + (rows * 10 + 3) +
      '" preserveAspectRatio="xMidYMin meet"><path d="' + d + '" fill="none" stroke="#222" stroke-width="1.2" stroke-linecap="square"/></svg>');
  }

  // The walls of a cols x rows maze as one SVG path, u units a cell.
  function mazePath(rand, cols, rows, u) {
    // Walls: right[i] and down[i] for cell i (row-major).
    var right = [];
    var down = [];
    var seen = [];
    for (var i = 0; i < cols * rows; i++) {
      right.push(true);
      down.push(true);
      seen.push(false);
    }
    var stack = [0];
    seen[0] = true;
    while (stack.length) {
      var cur = stack[stack.length - 1];
      var cx = cur % cols;
      var cy = Math.floor(cur / cols);
      var next = [];
      if (cx > 0 && !seen[cur - 1]) next.push(cur - 1);
      if (cx < cols - 1 && !seen[cur + 1]) next.push(cur + 1);
      if (cy > 0 && !seen[cur - cols]) next.push(cur - cols);
      if (cy < rows - 1 && !seen[cur + cols]) next.push(cur + cols);
      if (!next.length) {
        stack.pop();
        continue;
      }
      var n = next[Math.floor(rand() * next.length)];
      if (n === cur + 1) right[cur] = false;
      else if (n === cur - 1) right[n] = false;
      else if (n === cur + cols) down[cur] = false;
      else down[n] = false;
      seen[n] = true;
      stack.push(n);
    }
    // Outer border, leaving the entrance (top of the first cell) and the
    // exit (bottom of the last one) open.
    var d = "M" + u + " 0H" + cols * u + "V" + rows * u + "M" + (cols - 1) * u + " " + rows * u + "H0V0";
    for (var c = 0; c < cols * rows; c++) {
      var x = (c % cols) * u;
      var y = Math.floor(c / cols) * u;
      if (right[c] && c % cols < cols - 1) d += "M" + (x + u) + " " + y + "V" + (y + u);
      if (down[c] && Math.floor(c / cols) < rows - 1) d += "M" + x + " " + (y + u) + "H" + (x + u);
    }
    return d;
  }

  // --- Hidden poster: {{poster mandala 4821}}, {{poster maze 4821}},
  // {{poster img-1}} or {{poster img-1 fit}}. The same line goes on pages
  // 11, 12, 15 and 16. Opened at the 4-5 (or 6-7) spread with the near
  // pages flipped up, the booklet shows them as one A5 rectangle:
  //     11 16   <- upside down
  //     12 15
  // Each page prints its quarter of one big picture (148.5 x 210 mm), and
  // the top two print turned 180 degrees, so the unfolded poster reads the
  // right way up. On any other page the line shows a short note instead.
  var POSTER_PARTS = {
    "11": { col: 0, row: 0, turned: true },
    "16": { col: 1, row: 0, turned: true },
    "12": { col: 0, row: 1, turned: false },
    "15": { col: 1, row: 1, turned: false },
  };
  var POSTER_PAGES = ["11", "12", "15", "16"];
  var POSTER_W = 148.5;
  var POSTER_H = 210;

  // The page being rendered: renderCell sets it, so {{poster}} knows which
  // quarter to show.
  var renderingSlot = null;

  function parsePosterArgs(arg) {
    var toks = (arg || "").trim().split(/\s+/).filter(Boolean);
    var opts = { kind: "mandala", seed: "1", img: "", fit: false };
    var first = (toks[0] || "").toLowerCase();
    if (first === "mandala" || first === "maze") {
      opts.kind = first;
      opts.seed = toks[1] || "1";
    } else if (toks.length) {
      opts.kind = "picture";
      opts.img = toks[0];
      opts.fit = (toks[1] || "").toLowerCase() === "fit";
    }
    return opts;
  }

  // The whole poster, 148.5 x 210 mm.
  function posterArt(opts) {
    var svg = function (inner) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + POSTER_W + " " + POSTER_H + '">' + inner + "</svg>";
    };
    if (opts.kind === "picture") {
      var src = imageSrc(opts.img);
      if (!src) return '<div class="poster-missing">' + escapeHtml(t("Picture not found")) + "</div>";
      return '<img src="' + escapeHtml(src).replace(/"/g, "&quot;") + '" alt="" style="object-fit:' + (opts.fit ? "contain" : "cover") + '">';
    }
    if (opts.kind === "maze") {
      // 4.5 mm cells with a 6 mm margin: 30 x 44 cells.
      var cols = 30, rows = 44, u = 4.5;
      var x0 = (POSTER_W - cols * u) / 2, y0 = (POSTER_H - rows * u) / 2;
      return svg('<path transform="translate(' + x0 + " " + y0 + ')" d="' + mazePath(seededRandom("poster-maze-" + opts.seed), cols, rows, u) +
        '" fill="none" stroke="#222" stroke-width="0.45" stroke-linecap="square"/>');
    }
    // A big mandala in the middle and a small one in each corner.
    var big = (POSTER_W - 8) / 196;
    var small = 30 / 196;
    var out = '<g transform="translate(' + POSTER_W / 2 + " " + POSTER_H / 2 + ") scale(" + big.toFixed(4) + ')">' + mandalaShapes(opts.seed) + "</g>";
    [[19, 19], [POSTER_W - 19, 19], [19, POSTER_H - 19], [POSTER_W - 19, POSTER_H - 19]].forEach(function (c, i) {
      out += '<g transform="translate(' + c[0] + " " + c[1] + ") scale(" + small.toFixed(4) + ')">' + mandalaShapes(opts.seed + "-" + (i + 1)) + "</g>";
    });
    return svg(out);
  }

  function renderPoster(arg) {
    var page = renderingSlot ? String(PAGE_NUMBERS[renderingSlot.side][renderingSlot.name]) : "";
    var part = POSTER_PARTS[page];
    if (!part) {
      return presetBlock("poster-note", '<div class="poster-note">' + escapeHtml(t("The poster goes on pages 11, 12, 15 and 16. Choose “Hidden poster” in the Preset panel to put it there.")) + "</div>");
    }
    return '<div class="preset preset-poster' + (part.turned ? " poster-turned" : "") + '">' +
      '<div class="poster-art" style="left:' + (-part.col * POSTER_W / 2) + "mm;top:" + (-part.row * POSTER_H / 2) + 'mm">' +
      posterArt(parsePosterArgs(arg)) + "</div></div>";
  }

  // --- Shared expenses, Splitwise-style: {{expenses 3}} or
  // {{expenses Anna, Boris, Vika}}. Each row: what, amount, who paid, and a
  // box per person who shares it. Below, a balance per person.
  var EXPENSES_TEXT = {
    en: { title: "Shared expenses", what: "What", amount: "Amount", paid: "Paid by", split: "Split between",
      who: "Who", paidSum: "Paid", share: "Share", balance: "Balance", letters: "ABCD",
      hint: "Share = amount ÷ people ticked. Balance = paid − share: + gets money back, − owes." },
    ru: { title: "Общие траты", what: "Что", amount: "Сумма", paid: "Платил", split: "Делят",
      who: "Кто", paidSum: "Заплатил", share: "Доля", balance: "Итог", letters: "АБВГ",
      hint: "Доля = сумма ÷ сколько человек отмечено. Итог = заплатил − доля: плюс — ему вернут, минус — он должен." },
    eo: { title: "Komunaj elspezoj", what: "Kio", amount: "Sumo", paid: "Pagis", split: "Dividas",
      who: "Kiu", paidSum: "Pagis", share: "Parto", balance: "Saldo", letters: "ABCD",
      hint: "Parto = sumo ÷ markitaj homoj. Saldo = pagis − parto: + ricevos monon, − ŝuldas." },
  };

  function parseExpensesArgs(arg) {
    var text = (arg || "").trim();
    var names = text.indexOf(",") !== -1 ? text.split(",").map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 4) : [];
    if (names.length >= 2) return { count: names.length, names: names };
    var n = parseInt(text, 10);
    return { count: n >= 2 && n <= 4 ? n : 3, names: [] };
  }

  function renderExpenses(arg) {
    var opts = parseExpensesArgs(arg);
    var w = words(EXPENSES_TEXT);
    var labels = [];
    for (var p = 0; p < opts.count; p++) labels.push(opts.names[p] || w.letters.charAt(p));
    var head = labels.map(function (l) {
      return '<th class="exp-person">' + escapeHtml(opts.names.length ? l.slice(0, 3) : l) + "</th>";
    }).join("");
    var row = "<tr><td></td><td></td><td></td>" + new Array(opts.count + 1).join('<td class="exp-tick"><span></span></td>') + "</tr>";
    var namesLine = "";
    if (!opts.names.length) {
      namesLine = '<div class="exp-names">' + labels.map(function (l) {
        return '<span class="exp-name"><b>' + l + '</b><span class="jr-blank"></span></span>';
      }).join("") + "</div>";
    }
    var balance = '<table class="exp-table exp-balance"><tr><th>' + escapeHtml(w.who) + "</th><th>" + escapeHtml(w.paidSum) +
      "</th><th>" + escapeHtml(w.share) + "</th><th>" + escapeHtml(w.balance) + "</th></tr>";
    labels.forEach(function (l) {
      balance += "<tr><th>" + escapeHtml(l) + "</th><td></td><td></td><td></td></tr>";
    });
    balance += "</table>";
    return presetBlock("expenses",
      '<div class="exp-title">' + escapeHtml(w.title) + "</div>" + namesLine +
      '<table class="exp-table exp-main"><colgroup><col class="exp-what"><col class="exp-amount"><col class="exp-paid">' +
      new Array(opts.count + 1).join('<col class="exp-col-person">') + "</colgroup>" +
      '<tr><th rowspan="2">' + escapeHtml(w.what) + '</th><th rowspan="2">' + escapeHtml(w.amount) + '</th><th rowspan="2">' +
      escapeHtml(w.paid) + '</th><th colspan="' + opts.count + '">' + escapeHtml(w.split) + "</th></tr><tr>" + head + "</tr>" +
      new Array(13).join(row) + "</table>" + balance +
      '<div class="exp-hint">' + escapeHtml(w.hint) + "</div>");
  }

  // --- QR codes and barcodes for loyalty cards: {{qr TEXT | caption}} and
  // {{barcode 4006381333931 | caption}}. Both are drawn as SVG rectangles,
  // with no library: QR with error correction level M, in numeric mode
  // for digits only (as loyalty apps do: a smaller code with bigger
  // modules), otherwise in byte mode (versions 1-20, up to ~660 bytes), barcodes as EAN-13 / UPC-A / EAN-8
  // when the digits carry a valid check digit, otherwise Code 128.
  var CODE_TEXT = {
    en: { empty: "Type the card number or text in the panel.", tooLong: "Too long to fit on the page.",
      bad: "Code 128 takes only Latin letters, digits and ASCII signs." },
    ru: { empty: "Введите номер карты или текст в панели.", tooLong: "Слишком длинно, не помещается на странице.",
      bad: "Code 128 понимает только латиницу, цифры и знаки ASCII." },
    eo: { empty: "Tajpu la kartonumeron aŭ tekston en la panelo.", tooLong: "Tro longa por la paĝo.",
      bad: "Code 128 akceptas nur latinajn literojn, ciferojn kaj ASCII-signojn." },
  };

  // "DATA | caption": the caption is after the first " | ".
  function parseCodeArgs(arg) {
    var s = (arg || "").trim();
    var i = s.indexOf(" | ");
    return i === -1 ? { data: s, caption: "" } : { data: s.slice(0, i).trim(), caption: s.slice(i + 3).trim() };
  }

  // [EC codewords per block, blocks in group 1, data codewords each, blocks
  // in group 2, data codewords each] for level M, versions 1-20.
  var QR_M = [null,
    [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31],
    [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44], [30, 1, 50, 4, 51], [22, 6, 36, 2, 37],
    [22, 8, 37, 1, 38], [24, 4, 40, 5, 41], [24, 5, 41, 5, 42], [28, 7, 45, 3, 46], [28, 10, 46, 1, 47],
    [26, 9, 43, 4, 44], [26, 3, 44, 11, 45], [26, 3, 41, 13, 42]];

  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xff;
  }

  function rsDivisor(degree) {
    var r = [];
    for (var i = 0; i < degree - 1; i++) r.push(0);
    r.push(1);
    var root = 1;
    for (i = 0; i < degree; i++) {
      for (var j = 0; j < r.length; j++) {
        r[j] = gfMul(r[j], root);
        if (j + 1 < r.length) r[j] ^= r[j + 1];
      }
      root = gfMul(root, 2);
    }
    return r;
  }

  function rsRemainder(data, divisor) {
    var r = divisor.map(function () { return 0; });
    data.forEach(function (b) {
      var f = b ^ r.shift();
      r.push(0);
      divisor.forEach(function (c, i) { r[i] ^= gfMul(c, f); });
    });
    return r;
  }

  function qrAlignment(ver) {
    if (ver === 1) return [];
    var n = Math.floor(ver / 7) + 2;
    var step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
    var out = [6];
    for (var pos = ver * 4 + 10; out.length < n; pos -= step) out.splice(1, 0, pos);
    return out;
  }

  // The module matrix (true = dark) for the text, or null if too long.
  function qrMatrix(text) {
    var numeric = /^\d+$/.test(text);
    var bytes = [];
    var utf8 = unescape(encodeURIComponent(text));
    for (var i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
    // Numeric mode: 3 digits in 10 bits, 2 in 7, 1 in 4.
    var payload = numeric
      ? Math.floor(text.length / 3) * 10 + [0, 4, 7][text.length % 3]
      : bytes.length * 8;
    var ver, spec, capacity, countBits;
    for (ver = 1; ver <= 20; ver++) {
      spec = QR_M[ver];
      capacity = spec[1] * spec[2] + (spec[3] || 0) * (spec[4] || 0);
      countBits = numeric ? (ver < 10 ? 10 : 12) : (ver < 10 ? 8 : 16);
      if (4 + countBits + payload <= capacity * 8) break;
    }
    if (ver > 20) return null;

    // Bits: mode, length, the data, terminator, padding.
    var bits = [];
    function put(val, len) {
      for (var k = len - 1; k >= 0; k--) bits.push((val >>> k) & 1);
    }
    if (numeric) {
      put(1, 4);
      put(text.length, countBits);
      for (i = 0; i < text.length; i += 3) {
        var group = text.slice(i, i + 3);
        put(+group, [0, 4, 7, 10][group.length]);
      }
    } else {
      put(4, 4);
      put(bytes.length, countBits);
      bytes.forEach(function (b) { put(b, 8); });
    }
    put(0, Math.min(4, capacity * 8 - bits.length));
    put(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xec; bits.length < capacity * 8; pad ^= 0xec ^ 0x11) put(pad, 8);
    var data = [];
    for (i = 0; i < bits.length; i += 8) {
      var v = 0;
      for (var b = 0; b < 8; b++) v = (v << 1) | bits[i + b];
      data.push(v);
    }

    // Split into blocks, add error correction, interleave.
    var blocks = [];
    var divisor = rsDivisor(spec[0]);
    var at = 0;
    [[spec[1], spec[2]], [spec[3] || 0, spec[4] || 0]].forEach(function (g) {
      for (var n = 0; n < g[0]; n++) {
        var d = data.slice(at, at + g[1]);
        at += g[1];
        blocks.push({ data: d, ec: rsRemainder(d, divisor) });
      }
    });
    var codewords = [];
    var maxData = spec[4] || spec[2];
    for (i = 0; i < maxData; i++) {
      blocks.forEach(function (bl) { if (i < bl.data.length) codewords.push(bl.data[i]); });
    }
    for (i = 0; i < spec[0]; i++) {
      blocks.forEach(function (bl) { codewords.push(bl.ec[i]); });
    }

    var size = ver * 4 + 17;
    var mod = [], fn = [];
    for (i = 0; i < size; i++) {
      mod.push([]);
      fn.push([]);
      for (var j = 0; j < size; j++) {
        mod[i].push(false);
        fn[i].push(false);
      }
    }
    function set(x, y, dark) {
      mod[y][x] = dark;
      fn[y][x] = true;
    }
    // Timing lines, then finders (with separators) and alignment patterns.
    for (i = 0; i < size; i++) {
      set(6, i, i % 2 === 0);
      set(i, 6, i % 2 === 0);
    }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var x = c[0] + dx, y = c[1] + dy;
          var dist = Math.max(Math.abs(dx), Math.abs(dy));
          if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, dist !== 2 && dist !== 4);
        }
      }
    });
    var al = qrAlignment(ver);
    al.forEach(function (ax, ai) {
      al.forEach(function (ay, aj) {
        if ((ai === 0 && aj === 0) || (ai === 0 && aj === al.length - 1) || (ai === al.length - 1 && aj === 0)) return;
        for (var dy = -2; dy <= 2; dy++) {
          for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      });
    });
    function drawFormat(mask) {
      var d = mask; // level M is 00
      var rem = d;
      for (var k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var f = ((d << 10) | rem) ^ 0x5412;
      function bit(n) { return ((f >>> n) & 1) === 1; }
      for (k = 0; k <= 5; k++) set(8, k, bit(k));
      set(8, 7, bit(6));
      set(8, 8, bit(7));
      set(7, 8, bit(8));
      for (k = 9; k < 15; k++) set(14 - k, 8, bit(k));
      for (k = 0; k < 8; k++) set(size - 1 - k, 8, bit(k));
      for (k = 8; k < 15; k++) set(8, size - 15 + k, bit(k));
      set(8, size - 8, true);
    }
    drawFormat(0); // reserve the area
    if (ver >= 7) {
      var rem = ver;
      for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      var vb = (ver << 12) | rem;
      for (i = 0; i < 18; i++) {
        var on = ((vb >>> i) & 1) === 1;
        var a = size - 11 + (i % 3), c = Math.floor(i / 3);
        set(a, c, on);
        set(c, a, on);
      }
    }
    // Data in the zigzag, two columns at a time, from the bottom right.
    var idx = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (j = 0; j < 2; j++) {
          var x = right - j;
          var y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
          if (!fn[y][x] && idx < codewords.length * 8) {
            mod[y][x] = ((codewords[idx >>> 3] >>> (7 - (idx & 7))) & 1) === 1;
            idx++;
          }
        }
      }
    }

    var MASKS = [
      function (x, y) { return (x + y) % 2 === 0; },
      function (x, y) { return y % 2 === 0; },
      function (x) { return x % 3 === 0; },
      function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
      function (x, y) { return (x * y) % 2 + (x * y) % 3 === 0; },
      function (x, y) { return ((x * y) % 2 + (x * y) % 3) % 2 === 0; },
      function (x, y) { return ((x + y) % 2 + (x * y) % 3) % 2 === 0; },
    ];
    function applyMask(m) {
      for (var y = 0; y < size; y++) {
        for (var x = 0; x < size; x++) if (!fn[y][x] && MASKS[m](x, y)) mod[y][x] = !mod[y][x];
      }
    }
    // The standard penalty score; the mask with the lowest one wins.
    function penalty() {
      var score = 0, dark = 0;
      function lines(get) {
        for (var a = 0; a < size; a++) {
          var run = 1, row = "";
          for (var b = 0; b < size; b++) {
            var v = get(a, b);
            row += v ? "1" : "0";
            if (b > 0) {
              if (v === get(a, b - 1)) {
                run++;
                if (run === 5) score += 3;
                else if (run > 5) score++;
              } else run = 1;
            }
          }
          var pat = /(?=(00001011101|10111010000))/g, m;
          while ((m = pat.exec(row))) {
            score += 40;
            pat.lastIndex++;
          }
        }
      }
      lines(function (y, x) { return mod[y][x]; });
      lines(function (x, y) { return mod[y][x]; });
      for (var y = 0; y < size; y++) {
        for (var x = 0; x < size; x++) {
          if (mod[y][x]) dark++;
          if (x < size - 1 && y < size - 1) {
            var v = mod[y][x];
            if (v === mod[y][x + 1] && v === mod[y + 1][x] && v === mod[y + 1][x + 1]) score += 3;
          }
        }
      }
      score += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
      return score;
    }
    var best = 0, bestScore = Infinity;
    for (var m = 0; m < 8; m++) {
      applyMask(m);
      drawFormat(m);
      var s = penalty();
      if (s < bestScore) {
        bestScore = s;
        best = m;
      }
      applyMask(m);
    }
    applyMask(best);
    drawFormat(best);
    return mod;
  }

  // Dark modules as one path: a run of dark modules in a row is one
  // rectangle.
  function modulesPath(rows, x0, y0) {
    var d = "";
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        if (!row[x]) continue;
        var start = x;
        while (x + 1 < row.length && row[x + 1]) x++;
        d += "M" + (x0 + start) + " " + (y0 + y) + "h" + (x - start + 1) + "v1h-" + (x - start + 1) + "z";
      }
    });
    return d;
  }

  // --- Barcodes. EAN digits as L-code bit strings; R is the complement of
  // L, G the reverse of R.
  var EAN_L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
  var EAN_PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

  function eanR(d) {
    return EAN_L[d].replace(/./g, function (c) { return c === "1" ? "0" : "1"; });
  }

  function eanCheckOk(digits) {
    var sum = 0;
    for (var i = digits.length - 2, w = 3; i >= 0; i--, w = 4 - w) sum += +digits[i] * w;
    return (10 - (sum % 10)) % 10 === +digits[digits.length - 1];
  }

  // UPC-A is EAN-13 with a leading 0: the bars are the same.
  function eanBits(digits) {
    if (digits.length === 12) digits = "0" + digits;
    var bits = "101";
    if (digits.length === 8) {
      for (var i = 0; i < 4; i++) bits += EAN_L[+digits[i]];
      bits += "01010";
      for (i = 4; i < 8; i++) bits += eanR(+digits[i]);
    } else {
      var parity = EAN_PARITY[+digits[0]];
      for (i = 1; i <= 6; i++) {
        bits += parity[i - 1] === "L" ? EAN_L[+digits[i]] : eanR(+digits[i]).split("").reverse().join("");
      }
      bits += "01010";
      for (i = 7; i <= 12; i++) bits += eanR(+digits[i]);
    }
    return bits + "101";
  }

  // Code 128 bar/space widths for values 0-106 (106 = stop).
  var C128 = ("212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 " +
    "122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 " +
    "322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 " +
    "132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 " +
    "332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 " +
    "142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 " +
    "212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 " +
    "211214 211232 2331112").split(" ");

  // Code sets B (printable ASCII) and C (digit pairs), switching to C for
  // runs of 4+ digits. Returns the bit string, or null for other characters.
  function code128Bits(text) {
    if (!/^[\x20-\x7e]+$/.test(text)) return null;
    var vals = [];
    var set = "";
    var i = 0;
    function digitRun(from) {
      var n = 0;
      while (from + n < text.length && /\d/.test(text[from + n])) n++;
      return n;
    }
    while (i < text.length) {
      // 4+ digits go in C as pairs; an odd run leaves its first digit to B.
      var run = digitRun(i);
      if (run >= 4 && run % 2 === 0) {
        if (!set) vals.push(105);
        else vals.push(99);
        set = "C";
        while (digitRun(i) >= 2) {
          vals.push(+text.substr(i, 2));
          i += 2;
        }
        continue;
      }
      if (!set) vals.push(104);
      else if (set !== "B") vals.push(100);
      set = "B";
      vals.push(text.charCodeAt(i) - 32);
      i++;
    }
    var sum = vals[0];
    for (i = 1; i < vals.length; i++) sum += vals[i] * i;
    vals.push(sum % 103, 106);
    var bits = "";
    vals.forEach(function (v) {
      var w = C128[v];
      for (var k = 0; k < w.length; k++) bits += new Array(+w[k] + 1).join(k % 2 ? "0" : "1");
    });
    return bits;
  }

  function codeMessage(text) {
    return '<div class="code-message">' + escapeHtml(text) + "</div>";
  }

  function codeCaption(caption) {
    return caption ? '<div class="code-caption">' + inlineMd(escapeHtml(caption)) + "</div>" : "";
  }

  function renderBarcode(arg) {
    var w = words(CODE_TEXT);
    var o = parseCodeArgs(arg);
    if (!o.data) return presetBlock("code", codeCaption(o.caption) + codeMessage(w.empty));
    var digits = o.data.replace(/\s+/g, "");
    var ean = /^(\d{8}|\d{12,13})$/.test(digits) && eanCheckOk(digits);
    var bits = ean ? eanBits(digits) : code128Bits(o.data);
    if (!bits) return presetBlock("code", codeCaption(o.caption) + codeMessage(w.bad));
    var quiet = ean ? 11 : 10;
    var total = bits.length + 2 * quiet;
    // Module width: up to 0.5 mm, and the code at most 64 mm wide; narrower
    // than 0.19 mm phone cameras and scanners struggle to read.
    var m = Math.min(0.5, 64 / total);
    if (m < 0.19) return presetBlock("code", codeCaption(o.caption) + codeMessage(w.tooLong));
    var row = [];
    for (var i = 0; i < bits.length; i++) row.push(bits[i] === "1");
    var svg = '<svg class="code-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' 1" preserveAspectRatio="none" ' +
      'style="width:' + (total * m).toFixed(2) + 'mm;height:20mm" shape-rendering="crispEdges">' +
      '<path fill="#000" d="' + modulesPath([row], quiet, 0) + '"/></svg>';
    return presetBlock("code", codeCaption(o.caption) + svg + '<div class="code-text">' + escapeHtml(ean ? digits : o.data) + "</div>");
  }

  function renderQr(arg) {
    var w = words(CODE_TEXT);
    var o = parseCodeArgs(arg);
    if (!o.data) return presetBlock("code", codeCaption(o.caption) + codeMessage(w.empty));
    var mod = qrMatrix(o.data);
    if (!mod) return presetBlock("code", codeCaption(o.caption) + codeMessage(w.tooLong));
    var n = mod.length + 8; // 4-module quiet zone around
    var svg = '<svg class="code-svg code-qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + " " + n + '" shape-rendering="crispEdges">' +
      '<path fill="#000" d="' + modulesPath(mod, 4, 4) + '"/></svg>';
    var shown = o.data.length <= 80 ? '<div class="code-text code-text-qr">' + escapeHtml(o.data) + "</div>" : "";
    return presetBlock("code", codeCaption(o.caption) + svg + shown);
  }

  // --- In case of emergency: an ICE card. Anything given in the directive
  // is printed; anything left out stays a blank line or tick boxes to fill
  // in by hand. Only the signature is always by hand.
  //   {{ice name=Anna Ivanova | contact=Oleg Ivanov | relation=relative |
  //     phone=+7 900 000-00-00 | blood=B+ | allergy=penicillin |
  //     conditions=no | organs=yes | date=2026-11-29}}
  // allergy / conditions: "no", "yes", or the details (meaning yes).
  // organs: "yes" (consent) or "no" (refuse). {{ice B+}} also works.
  var ICE_TEXT = {
    en: { title: "In case of emergency", owner: "Name", contact: "Emergency contact", relation: "Relation",
      phone: "Contact's phone", blood: "Blood type", allergy: "Allergies", conditions: "Contraindications",
      organs: "Organ donation after death", consent: "I consent", refuse: "I refuse", no: "None", yes: "Yes:",
      sign: "Signature", date: "Date",
      relations: { friend: "friend", relative: "relative", colleague: "colleague", partner: "partner" } },
    ru: { title: "На экстренный случай", owner: "Владелец", contact: "Кому сообщить", relation: "Кем приходится",
      phone: "Телефон", blood: "Группа крови", allergy: "Аллергия", conditions: "Противопоказания",
      organs: "Донорство органов после смерти", consent: "Согласен(на)", refuse: "Запрещаю", no: "Нет", yes: "Есть:",
      sign: "Подпись", date: "Дата",
      relations: { friend: "друг", relative: "родственник", colleague: "коллега", partner: "партнёр" } },
    eo: { title: "Okaze de krizo", owner: "Nomo", contact: "Kontaktpersono", relation: "Rilato",
      phone: "Telefono", blood: "Sangogrupo", allergy: "Alergioj", conditions: "Kontraŭindikoj",
      organs: "Organdonaco post morto", consent: "Mi konsentas", refuse: "Mi rifuzas", no: "Ne", yes: "Jes:",
      sign: "Subskribo", date: "Dato",
      relations: { friend: "amiko", relative: "parenco", colleague: "kolego", partner: "partnero" } },
  };

  var ICE_KEYS = ["name", "contact", "relation", "phone", "blood", "allergy", "conditions", "organs", "date"];

  // Blood type as "B+" or "AB-": ABO letter (0 or O), then the Rh sign.
  // Printed in both notations, the ABO letter and the Roman group number:
  // "B (III) Rh+".
  var BLOOD_GROUPS = { "0": "0 (I)", A: "A (II)", B: "B (III)", AB: "AB (IV)" };

  function parseBlood(arg) {
    var m = /^(0|O|AB|A|B)\s*([+\-−])$/i.exec((arg || "").trim());
    if (!m) return "";
    var g = m[1].toUpperCase() === "O" ? "0" : m[1].toUpperCase();
    return g + (m[2] === "+" ? "+" : "-");
  }

  function parseIceArgs(arg) {
    var o = {};
    ICE_KEYS.forEach(function (k) { o[k] = ""; });
    (arg || "").split("|").forEach(function (part) {
      var m = /^\s*([a-z]+)\s*=\s*(.*?)\s*$/i.exec(part);
      if (m && ICE_KEYS.indexOf(m[1].toLowerCase()) !== -1) o[m[1].toLowerCase()] = m[2];
      else if (parseBlood(part)) o.blood = part.trim();
    });
    o.blood = parseBlood(o.blood);
    return o;
  }

  // An ICE card brought back from an .md file shows today's date, not the
  // day it was saved (a card left without a date stays without).
  function withIceToday(pages) {
    var out = {};
    Object.keys(pages).forEach(function (n) {
      out[n] = (pages[n] || "").replace(/^(\s*\{\{\s*ice\b[^\n]*?\bdate\s*=\s*)[^|}\n]*?(?=\s*(?:\||\}\}|$))/gim, "$1" + todayIso());
    });
    return out;
  }

  function renderIce(arg) {
    var w = words(ICE_TEXT);
    var o = parseIceArgs(arg);
    function box(label, checked) {
      return '<span class="ice-opt"><span class="check-box' + (checked ? " checked" : "") + '"></span>' + escapeHtml(label) + "</span>";
    }
    // A row: the label on the left, the value (or a blank line) on the right.
    function row(label, value, cls) {
      return '<div class="ice-row' + (cls ? " " + cls : "") + '"><div class="ice-label">' + escapeHtml(label) + "</div>" +
        '<div class="ice-value">' + value + "</div></div>";
    }
    function text(v) {
      return v ? '<span class="ice-filled">' + escapeHtml(v) + "</span>" : "";
    }
    // "no" / "yes" / details: the boxes, ticked when known, then the details.
    function yesNo(v) {
      var lv = v.toLowerCase();
      var no = lv === "no", yes = !!v && !no;
      var details = yes && lv !== "yes" ? v : "";
      return '<div class="ice-opts">' + box(w.no, no) + box(w.yes, yes) + "</div>" +
        (no ? "" : '<div class="ice-detail">' + text(details) + "</div>");
    }
    var relation = o.relation ? w.relations[o.relation.toLowerCase()] || o.relation : "";
    var blood = o.blood ? text(BLOOD_GROUPS[o.blood.slice(0, -1)] + " Rh" + (o.blood.slice(-1) === "+" ? "+" : "−")) : "";
    var organs = o.organs.toLowerCase();
    var date = "";
    var dm = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(o.date);
    if (dm) {
      date = uiLang() === "en"
        ? new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(new Date(+dm[1], +dm[2] - 1, +dm[3]))
        : pad2(+dm[3]) + "." + pad2(+dm[2]) + "." + dm[1];
    }
    else date = o.date;
    return presetBlock("ice",
      '<div class="ice-title">' + escapeHtml(w.title) + ' <span class="ice-tag">ICE</span></div>' +
      row(w.owner, text(o.name)) +
      row(w.contact, text(o.contact)) +
      row(w.relation, text(relation)) +
      row(w.phone, text(o.phone)) +
      row(w.blood, blood) +
      row(w.allergy, yesNo(o.allergy), "ice-row-boxes") +
      row(w.conditions, yesNo(o.conditions), "ice-row-boxes") +
      row(w.organs, '<div class="ice-opts">' + box(w.consent, organs === "yes") + box(w.refuse, organs === "no") + "</div>", "ice-row-boxes") +
      '<div class="ice-sign">' + row(w.date, text(date)) + row(w.sign, "") + "</div>");
  }

  // --- Crosswords and word searches (filwords): ready-made Russian puzzles
  // from web/puzzles-ru.js, built by tools/puzzles/make_puzzles.py.
  //   {{crossword 7}}          the grid with numbers
  //   {{crossword 7 clues}}    across / down clues (for the facing page)
  //   {{crossword 7 answers}}  the filled grid, always upside down so it
  //                            isn't read by accident
  //   {{filword 7}}, {{filword 7 answers}}
  var PUZZLE_TEXT = {
    en: { crossword: "Crossword", filword: "Word search", clues: "clues", answers: "Answers", across: "Across",
      down: "Down", find: "Find the words: across, down and diagonally.", missing: "No puzzle with this number." },
    ru: { crossword: "Кроссворд", filword: "Филворд", clues: "вопросы", answers: "Ответы", across: "По горизонтали",
      down: "По вертикали", find: "Найдите слова: по горизонтали, по вертикали и по диагонали.", missing: "Нет головоломки с таким номером." },
    eo: { crossword: "Krucvortenigmo", filword: "Vortserĉo", clues: "demandoj", answers: "Respondoj", across: "Horizontale",
      down: "Vertikale", find: "Trovu la vortojn: horizontale, vertikale kaj diagonale.", missing: "Ne estas enigmo kun ĉi tiu numero." },
  };

  function puzzleList(kind) {
    var p = window.FOLDLET_PUZZLES || {};
    return (kind === "filword" ? p.filwords : p.crosswords) || [];
  }

  // "7 answers" -> {n: 7, part: "answers"}
  function parsePuzzleArgs(arg) {
    var o = { n: 1, part: "grid" };
    (arg || "").split(/\s+/).filter(Boolean).forEach(function (w) {
      var lw = w.toLowerCase();
      if (/^\d+$/.test(w)) o.n = +w;
      else if (lw === "clues" || lw === "answers") o.part = lw;
    });
    return o;
  }

  function puzzleTitle(kind, n, extra) {
    var w = words(PUZZLE_TEXT);
    return '<div class="puzzle-title">' + escapeHtml(w[kind] + " № " + n + (extra ? " · " + extra : "")) + "</div>";
  }

  // Numbers go on cells where an across or down word starts, in reading
  // order. Returns {cells: {"x,y": letter}, nums: {"x,y": n}, list: words
  // with their numbers}.
  function crosswordNumbers(c) {
    var cells = {}, starts = {};
    c.words.forEach(function (wd) {
      for (var i = 0; i < wd[0].length; i++) {
        cells[(wd[2] + (wd[4] ? 0 : i)) + "," + (wd[3] + (wd[4] ? i : 0))] = wd[0][i];
      }
      starts[wd[2] + "," + wd[3]] = [wd[3], wd[2]];
    });
    var keys = Object.keys(starts).sort(function (a, b) {
      return starts[a][0] - starts[b][0] || starts[a][1] - starts[b][1];
    });
    var nums = {};
    keys.forEach(function (k, i) { nums[k] = i + 1; });
    var list = c.words.map(function (wd) {
      return { word: wd[0], clue: wd[1], dir: wd[4], n: nums[wd[2] + "," + wd[3]] };
    });
    list.sort(function (a, b) { return a.n - b.n; });
    return { cells: cells, nums: nums, list: list };
  }

  // The grid in 10-unit cells; letters only on the answers page.
  function crosswordSvg(c, info, letters) {
    var s = "";
    Object.keys(info.cells).forEach(function (k) {
      var xy = k.split(","), x = +xy[0] * 10, y = +xy[1] * 10;
      s += '<rect x="' + x + '" y="' + y + '" width="10" height="10"/>';
      if (info.nums[k]) s += '<text class="cw-num" x="' + (x + 0.9) + '" y="' + (y + 3.1) + '">' + info.nums[k] + "</text>";
      if (letters) s += '<text class="cw-letter" x="' + (x + 5) + '" y="' + (y + 7.4) + '">' + info.cells[k] + "</text>";
    });
    return '<svg class="preset-svg puzzle-svg" viewBox="-0.5 -0.5 ' + (c.w * 10 + 1) + " " + (c.h * 10 + 1) +
      '" xmlns="http://www.w3.org/2000/svg">' + s + "</svg>";
  }

  function renderCrossword(arg) {
    var w = words(PUZZLE_TEXT);
    var o = parsePuzzleArgs(arg);
    var c = puzzleList("crossword")[o.n - 1];
    if (!c) return presetBlock("puzzle", codeMessage(w.missing));
    var info = crosswordNumbers(c);
    if (o.part === "clues") {
      var block = function (dir, label) {
        return '<div class="cw-head">' + escapeHtml(label) + '</div><ol class="cw-clues">' +
          info.list.filter(function (it) { return it.dir === dir; }).map(function (it) {
            return '<li><b>' + it.n + ".</b> " + escapeHtml(it.clue) + "</li>";
          }).join("") + "</ol>";
      };
      return presetBlock("puzzle puzzle-clues", puzzleTitle("crossword", o.n, w.clues) + block(0, w.across) + block(1, w.down));
    }
    if (o.part === "answers") {
      return presetBlock("puzzle puzzle-flip", puzzleTitle("crossword", o.n, w.answers) + crosswordSvg(c, info, true));
    }
    return presetBlock("puzzle", puzzleTitle("crossword", o.n, c.theme) + crosswordSvg(c, info, false));
  }

  function renderFilword(arg) {
    var w = words(PUZZLE_TEXT);
    var o = parsePuzzleArgs(arg);
    var f = puzzleList("filword")[o.n - 1];
    if (!f) return presetBlock("puzzle", codeMessage(w.missing));
    var answers = o.part === "answers";
    var s = "";
    // On the answers page each word is outlined by a rounded band.
    if (answers) {
      f.words.forEach(function (wd) {
        var len = wd[0].length - 1;
        s += '<line class="fw-band" x1="' + (wd[1] * 10 + 5) + '" y1="' + (wd[2] * 10 + 5) + '" x2="' +
          ((wd[1] + wd[3] * len) * 10 + 5) + '" y2="' + ((wd[2] + wd[4] * len) * 10 + 5) + '"/>';
      });
    }
    for (var y = 0; y < f.h; y++) {
      for (var x = 0; x < f.w; x++) {
        s += '<text class="fw-letter" x="' + (x * 10 + 5) + '" y="' + (y * 10 + 7.2) + '">' + f.grid.charAt(y * f.w + x) + "</text>";
      }
    }
    var svg = '<svg class="preset-svg puzzle-svg" viewBox="0 0 ' + f.w * 10 + " " + f.h * 10 +
      '" xmlns="http://www.w3.org/2000/svg"><rect class="fw-frame" x="0" y="0" width="' + f.w * 10 + '" height="' + f.h * 10 + '"/>' + s + "</svg>";
    if (answers) return presetBlock("puzzle puzzle-flip", puzzleTitle("filword", o.n, w.answers) + svg);
    var list = f.words.map(function (wd) { return wd[0]; }).sort();
    return presetBlock("puzzle", puzzleTitle("filword", o.n) + '<div class="fw-hint">' + escapeHtml(w.find) + "</div>" + svg +
      '<div class="fw-words">' + list.map(function (wd) { return "<span>" + escapeHtml(wd) + "</span>"; }).join("") + "</div>");
  }

  // --- Chess: an opening on a spread, any position, a score sheet.
  //   {{opening 3}}             diagram and moves (left page of a spread)
  //   {{opening 3 ideas}}       plans for both sides (the facing page)
  //   add "long" for full notation: Ng1-f3 instead of Nf3
  //   {{chess}}, {{chess empty}}, {{chess FEN | caption}}
  //   {{scoresheet}}
  // Data and the cburnett pieces (CC BY-SA 3.0) are in web/chess.js, built
  // by tools/chess/make_chess.py.
  var CHESS_LETTERS = {
    en: { K: "K", Q: "Q", R: "R", B: "B", N: "N" },
    ru: { K: "Кр", Q: "Ф", R: "Л", B: "С", N: "К" },
    eo: { K: "R", Q: "D", R: "T", B: "K", N: "Ĉ" },
  };
  var CHESS_TEXT = {
    en: { white: "White", black: "Black", note: "Remember", after: "Position after", missing: "No opening with this number.",
      badFen: "Can't read this position (FEN).", sheet: "Game record", event: "Event", date: "Date", round: "Round",
      result: "Result" },
    ru: { white: "Белые", black: "Чёрные", note: "Важно", after: "Позиция после", missing: "Нет дебюта с таким номером.",
      badFen: "Не получается прочитать позицию (FEN).", sheet: "Запись партии", event: "Турнир", date: "Дата", round: "Тур",
      result: "Результат" },
    eo: { white: "Blanko", black: "Nigro", note: "Memoru", after: "Pozicio post", missing: "Ne estas malfermaĵo kun ĉi tiu numero.",
      badFen: "Ne eblas legi ĉi tiun pozicion (FEN).", sheet: "Partiregistro", event: "Turniro", date: "Dato", round: "Rondo",
      result: "Rezulto" },
  };
  var START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";

  function chessData() {
    return window.FOLDLET_CHESS || { pieces: {}, openings: [] };
  }

  // A move in the site language's piece letters: "Nf3" -> "Кf3".
  function chessMove(m) {
    var letters = CHESS_LETTERS[uiLang()] || CHESS_LETTERS.en;
    return m.replace(/^[KQRBN]/, function (p) { return letters[p]; }).replace(/([a-h][1-8])-([a-h][1-8])/, "$1–$2");
  }

  // The board part of a FEN as 8 rows of 8 ("" = empty), or null.
  function parseFen(fen) {
    var rows = (fen || "").split(/\s+/)[0].split("/");
    if (rows.length !== 8) return null;
    var board = [];
    for (var r = 0; r < 8; r++) {
      var row = [];
      for (var i = 0; i < rows[r].length; i++) {
        var ch = rows[r].charAt(i);
        if (/[1-8]/.test(ch)) for (var k = 0; k < +ch; k++) row.push("");
        else if (/[pnbrqk]/i.test(ch)) row.push(ch);
        else return null;
      }
      if (row.length !== 8) return null;
      board.push(row);
    }
    return board;
  }

  // The board in 45-unit squares (the size the pieces are drawn at), with
  // the files under it and the ranks on the left.
  function chessBoardSvg(board) {
    var pieces = chessData().pieces;
    var s = "";
    for (var r = 0; r < 8; r++) {
      for (var f = 0; f < 8; f++) {
        var x = 14 + f * 45, y = r * 45;
        if ((r + f) % 2) s += '<rect class="chess-dark" x="' + x + '" y="' + y + '" width="45" height="45"/>';
        var p = board[r][f];
        if (p) {
          var key = (p === p.toUpperCase() ? "w" : "b") + p.toUpperCase();
          s += '<svg x="' + x + '" y="' + y + '" width="45" height="45" viewBox="0 0 45 45">' + (pieces[key] || "") + "</svg>";
        }
      }
      s += '<text class="chess-coord" x="7" y="' + (r * 45 + 26) + '">' + (8 - r) + "</text>";
    }
    for (f = 0; f < 8; f++) s += '<text class="chess-coord" x="' + (14 + f * 45 + 22.5) + '" y="372">' + "abcdefgh".charAt(f) + "</text>";
    s += '<rect class="chess-frame" x="14" y="0" width="360" height="360"/>';
    return '<svg class="chess-board" viewBox="0 0 376 376" xmlns="http://www.w3.org/2000/svg">' + s + "</svg>";
  }

  function parseOpeningArgs(arg) {
    var o = { n: 1, part: "moves", notation: "short" };
    (arg || "").split(/\s+/).filter(Boolean).forEach(function (w) {
      var lw = w.toLowerCase();
      if (/^\d+$/.test(w)) o.n = +w;
      else if (lw === "ideas") o.part = "ideas";
      else if (lw === "long" || lw === "short") o.notation = lw;
    });
    return o;
  }

  function openingName(op) {
    return op.name[uiLang()] || op.name.en;
  }

  function renderOpening(arg) {
    var w = words(CHESS_TEXT);
    var o = parseOpeningArgs(arg);
    var op = chessData().openings[o.n - 1];
    if (!op) return presetBlock("chess", codeMessage(w.missing));
    var title = '<div class="chess-title">' + escapeHtml(openingName(op)) + ' <span class="chess-eco">' + op.eco + "</span></div>";
    if (o.part === "ideas") {
      var ideas = op.ideas[uiLang()] || op.ideas.en;
      return presetBlock("chess chess-ideas", title + [w.white, w.black, w.note].map(function (head, i) {
        return '<div class="chess-head">' + escapeHtml(head) + '</div><p class="chess-text">' + escapeHtml(ideas[i]) + "</p>";
      }).join(""));
    }
    var col = o.notation === "long" ? 1 : 0;
    function moveLabel(ply) {
      var n = Math.floor(ply / 2) + 1;
      return n + (ply % 2 ? "... " : ". ") + chessMove(op.moves[ply][col]);
    }
    var rows = "";
    for (var i = 0; i < op.moves.length; i += 2) {
      rows += "<li><b>" + (i / 2 + 1) + ".</b> " + escapeHtml(chessMove(op.moves[i][col])) +
        (op.moves[i + 1] ? " " + escapeHtml(chessMove(op.moves[i + 1][col])) : "") + "</li>";
    }
    return presetBlock("chess chess-opening" + (o.notation === "long" ? " chess-long" : ""), title + chessBoardSvg(parseFen(op.fen)) +
      '<div class="chess-after">' + escapeHtml(w.after + " " + moveLabel(op.key - 1)) + "</div>" +
      '<ol class="chess-moves" style="grid-template-rows:repeat(' + Math.ceil(op.moves.length / 4) + ',auto)">' + rows + "</ol>");
  }

  function renderChessBoard(arg) {
    var w = words(CHESS_TEXT);
    var o = parseCodeArgs(arg);
    var kind = o.data.toLowerCase();
    var fen = !kind || kind === "start" ? START_FEN : kind === "empty" ? "8/8/8/8/8/8/8/8" : o.data;
    var board = parseFen(fen);
    var caption = o.caption ? '<div class="chess-caption">' + inlineMd(escapeHtml(o.caption)) + "</div>" : "";
    return presetBlock("chess chess-position", caption + (board ? chessBoardSvg(board) : codeMessage(w.badFen)));
  }

  function renderScoresheet() {
    var w = words(CHESS_TEXT);
    function field(label) {
      return '<span class="ss-field"><span class="ss-label">' + escapeHtml(label) + '</span><span class="ss-line"></span></span>';
    }
    function table(from) {
      var t = '<table class="ss-table"><tr><th></th><th>' + escapeHtml(w.white) + "</th><th>" + escapeHtml(w.black) + "</th></tr>";
      for (var n = from; n < from + 20; n++) t += "<tr><td>" + n + "</td><td></td><td></td></tr>";
      return t + "</table>";
    }
    return presetBlock("scoresheet",
      '<div class="chess-title">' + escapeHtml(w.sheet) + "</div>" +
      '<div class="ss-fields">' + field(w.white) + field(w.black) + field(w.event) + field(w.round) + field(w.date) + field(w.result) + "</div>" +
      '<div class="ss-tables">' + table(1) + table(21) + "</div>");
  }

  var DIRECTIVES = {
    hours: function (arg) {
      return renderTracker("hours", arg);
    },
    days: function (arg) {
      return renderTracker("days", arg);
    },
    calendar: renderCalendar,
    grid: renderGrid,
    dots: renderDots,
    lines: renderLines,
    checklist: renderChecklist,
    wheel: renderWheel,
    mandala: renderMandala,
    poster: renderPoster,
    sudoku: renderSudoku,
    yatzy: renderYatzy,
    iso: renderIso,
    hex: renderHex,
    isodots: renderIsoDots,
    qr: renderQr,
    cover: renderCover,
    corner: renderCorner,
    art: renderArt,
    barcode: renderBarcode,
    ice: renderIce,
    crossword: renderCrossword,
    filword: renderFilword,
    opening: renderOpening,
    chess: renderChessBoard,
    scoresheet: renderScoresheet,
    eisenhower: renderEisenhower,
    decision: renderDecision,
    gratitude: renderGratitude,
    staff: renderStaff,
    cornell: renderCornell,
    storyboard: renderStoryboard,
    maze: renderMaze,
    expenses: renderExpenses,
  };

  // The text a preset puts on a page (what "Apply preset" inserts).
  var PRESETS = {
    calendar: calendarDirective,
    yatzy: function () {
      return "{{yatzy " + document.getElementById("yatzy-players").value + "}}";
    },
    // One menu entry for all the rulings; the kind is the directive name.
    paper: function () {
      var kind = document.getElementById("paper-kind").value;
      var step = paperStep(kind, document.getElementById("paper-step").value);
      return "{{" + kind + (step !== PAPER_STEP[kind] ? " " + step : "") + "}}";
    },
    // One line per code in the panel's list, so a card can carry several.
    code: function () {
      return codeRows().map(function (row) {
        var data = row.querySelector(".code-data").value.replace(/\s+/g, " ").trim();
        var caption = row.querySelector(".code-caption").value.replace(/\s+/g, " ").trim();
        return "{{" + row.querySelector(".code-kind").value + (data ? " " + data : "") + (caption ? " | " + caption : "") + "}}";
      }).join("\n");
    },
    crossword: function () {
      var part = document.getElementById("crossword-part").value;
      return "{{crossword " + document.getElementById("crossword-num").value + (part !== "grid" ? " " + part : "") + "}}";
    },
    filword: function () {
      var n = Math.min(Math.max(parseInt(document.getElementById("filword-num").value, 10) || 1, 1), puzzleList("filword").length);
      return "{{filword " + n + (document.getElementById("filword-part").value === "answers" ? " answers" : "") + "}}";
    },
    opening: function () {
      return "{{opening " + document.getElementById("opening-num").value +
        (document.getElementById("opening-part").value === "ideas" ? " ideas" : "") +
        (document.getElementById("opening-notation").value === "long" ? " long" : "") + "}}";
    },
    chess: function () {
      var kind = document.getElementById("chess-kind").value;
      var fen = document.getElementById("chess-fen").value.trim().split(/\s+/)[0];
      var caption = document.getElementById("chess-caption").value.replace(/[|\s]+/g, " ").trim();
      var what = kind === "fen" ? fen : kind === "empty" ? "empty" : caption ? "start" : "";
      return "{{chess" + (what ? " " + what : "") + (caption ? " | " + caption : "") + "}}";
    },
    scoresheet: function () {
      return "{{scoresheet}}";
    },
    ice: function () {
      function val(id) {
        return document.getElementById(id).value.replace(/[|\s]+/g, " ").trim();
      }
      // A yes/no menu with details: "no", the details, or "yes".
      function yesNo(id) {
        var v = val(id);
        return v === "yes" ? val(id + "-text") || "yes" : v;
      }
      var o = {
        name: val("ice-name"),
        contact: val("ice-contact"),
        relation: val("ice-relation") === "other" ? val("ice-relation-other") : val("ice-relation"),
        phone: val("ice-phone"),
        blood: val("ice-blood"),
        allergy: yesNo("ice-allergy"),
        conditions: yesNo("ice-conditions"),
        organs: val("ice-organs"),
        date: val("ice-date"),
      };
      var parts = ICE_KEYS.filter(function (k) { return o[k]; }).map(function (k) { return k + "=" + o[k]; });
      return "{{ice" + (parts.length ? " " + parts.join(" | ") : "") + "}}";
    },
    eisenhower: function () {
      return "{{eisenhower}}";
    },
    decision: function () {
      var topic = panelText("decision-topic");
      return "{{decision" + (topic ? " " + topic : "") + "}}";
    },
    journal: function () {
      return "{{gratitude}}";
    },
    staff: function () {
      return "{{staff " + document.getElementById("staff-count").value + "}}";
    },
    cornell: function () {
      var topic = panelText("cornell-topic");
      return "{{cornell" + (topic ? " " + topic : "") + "}}";
    },
    storyboard: function () {
      return "{{storyboard " + document.getElementById("storyboard-count").value + "}}";
    },
    poster: function () {
      var kind = document.getElementById("poster-kind").value;
      if (kind === "picture") {
        return posterPicture ? "{{poster " + posterPicture + (document.getElementById("poster-fit").checked ? " fit" : "") + "}}" : "";
      }
      if (!posterSeed || posterSeed.kind !== kind) posterSeed = { kind: kind, seed: String(100000 + Math.floor(Math.random() * 900000)) };
      return "{{poster " + kind + " " + posterSeed.seed + "}}";
    },
    maze: function () {
      // A new seed each time, like the sudoku.
      return "{{maze " + (100000 + Math.floor(Math.random() * 900000)) + "}}";
    },
    expenses: function () {
      var names = panelList("expenses-names");
      return "{{expenses " + (names.length >= 2 ? names.slice(0, 4).join(", ") : document.getElementById("expenses-people").value) + "}}";
    },
    checklist: function () {
      return "{{checklist}}";
    },
    wheel: function () {
      var areas = panelList("wheel-areas");
      return "{{wheel " + (areas.length ? areas : defaultWheelLabels()).join(", ") + "}}";
    },
    mandala: function () {
      // A new random seed each time: every Apply draws a new mandala.
      return "{{mandala " + (100000 + Math.floor(Math.random() * 900000)) + "}}";
    },
    sudoku: function () {
      // A new seed each time, like the mandala; level and count from the panel.
      return "{{sudoku " + (100000 + Math.floor(Math.random() * 900000)) + " " +
        document.getElementById("sudoku-level").value + " " + document.getElementById("sudoku-count").value + "}}";
    },
    tracker: trackerDirective,
  };

  // A panel text field as it can go into a preset line (no braces, one line).
  function panelText(id) {
    return document.getElementById(id).value.replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
  }

  // The QR / barcode card's list of codes: a row each, up to CODE_MAX (more do
  // not fit on a page). Rows
  // are made from English HTML and then translated, so switching the
  // language later still finds their English originals.
  var CODE_MAX = 3;

  function codeRows() {
    return [].slice.call(document.querySelectorAll("#code-list .code-row"));
  }

  function codeRowHtml() {
    return '<div class="code-row">' +
      '<div class="code-row-head"><select class="code-kind" aria-label="Code type">' +
      '<option value="barcode">Barcode</option><option value="qr">QR code</option></select>' +
      '<button class="btn btn-ghost btn-icon code-remove" type="button" title="Remove code" aria-label="Remove code">×</button></div>' +
      '<input class="code-data" type="text" placeholder="Card number or text" aria-label="Card number or text">' +
      '<input class="code-caption" type="text" placeholder="Caption, e.g. the shop" aria-label="Caption">' +
      "</div>";
  }

  function syncCodeButtons() {
    var rows = codeRows();
    rows.forEach(function (row) { row.querySelector(".code-remove").hidden = rows.length < 2; });
    document.getElementById("btn-add-code").disabled = rows.length >= CODE_MAX;
  }

  // codes: [{kind, data, caption}]; at least one row is always there.
  function setCodeRows(codes) {
    if (!codes.length) codes = [{ kind: "barcode", data: "", caption: "" }];
    codes = codes.slice(0, CODE_MAX);
    // Same number of rows: only the values change, so typing keeps focus.
    if (codeRows().length !== codes.length) {
      document.getElementById("code-list").innerHTML = codes.map(codeRowHtml).join("");
      translateStatic();
    }
    codeRows().forEach(function (row, i) {
      row.querySelector(".code-kind").value = codes[i].kind;
      row.querySelector(".code-data").value = codes[i].data;
      row.querySelector(".code-caption").value = codes[i].caption;
    });
    syncCodeButtons();
  }

  function codeRowValues() {
    return codeRows().map(function (row) {
      return { kind: row.querySelector(".code-kind").value, data: row.querySelector(".code-data").value,
        caption: row.querySelector(".code-caption").value };
    });
  }

  // A comma-separated panel field as a list.
  function panelList(id) {
    return panelText(id).split(",").map(function (s) { return s.trim(); }).filter(Boolean);
  }

  // Builds {{calendar ...}} from the panel: the view, its period (a month,
  // a year or any day of the week) and the first day of the week.
  var CAL_PERIOD_INPUT = { month: "cal-month", "3months": "cal-month", year: "cal-year", week: "cal-date" };

  function calendarDirective() {
    var view = document.getElementById("cal-view").value;
    var period = document.getElementById(CAL_PERIOD_INPUT[view]).value.trim();
    return "{{calendar " + (period ? period + " " : "") + view + " " + document.getElementById("cal-start").value + "}}";
  }

  // The three period inputs show the same moment, so switching the view
  // keeps the period.
  function setCalendarInputs(year, month, day) {
    document.getElementById("cal-month").value = year + "-" + pad2(month + 1);
    document.getElementById("cal-year").value = String(year);
    document.getElementById("cal-date").value = year + "-" + pad2(month + 1) + "-" + pad2(day);
  }

  function calendarInputChanged(e) {
    var v = e.target.value;
    var m;
    if (e.target.id === "cal-month" && (m = /^(\d{4})-(\d{2})$/.exec(v))) setCalendarInputs(+m[1], +m[2] - 1, 1);
    else if (e.target.id === "cal-date" && (m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v))) setCalendarInputs(+m[1], +m[2] - 1, +m[3]);
    else if (e.target.id === "cal-year" && /^\d{4}$/.test(v)) {
      var d = /^\d{4}-(\d{2})-(\d{2})$/.exec(document.getElementById("cal-date").value) || [0, "01", "01"];
      setCalendarInputs(+v, +d[1] - 1, Math.min(+d[2], new Date(+v, +d[1], 0).getDate()));
    }
  }

  function localeWeekStart() {
    return firstDayOfWeek(navigator.language || "en") === 7 ? "sun" : "mon";
  }

  // Builds {{hours ...}} / {{days ...}} from the editor's tracker options.
  function trackerDirective() {
    var unit = document.getElementById("tracker-unit").value;
    var parts = [unit];
    var length = trackerLength();
    if (length !== TRACKER_DEFAULT) parts.push(String(length));
    if (unit === "hours") {
      var dt = document.getElementById("tracker-start-time").value; // "YYYY-MM-DDTHH:MM" or ""
      if (dt) parts.push(dt.slice(0, 10), dt.slice(11, 16));
    } else {
      var d = document.getElementById("tracker-start-date").value; // "YYYY-MM-DD" or ""
      if (d) parts.push(d);
    }
    parts.push(document.getElementById("tracker-shape").value);
    if (document.getElementById("tracker-marks").checked) parts.push("marks");
    if (document.getElementById("tracker-hints").checked) parts.push("hints");
    var done = Math.min(Math.max(parseInt(document.getElementById("tracker-done").value, 10) || 0, 0), length);
    if (done) parts.push("done", String(done));
    return "{{" + parts.join(" ") + "}}";
  }

  function trackerLength() {
    var n = parseInt(document.getElementById("tracker-length").value, 10);
    return isNaN(n) ? TRACKER_DEFAULT : Math.min(Math.max(n, 1), TRACKER_MAX);
  }

  // "Up to now": the cells already over between the panel's start and now
  // (hours: whole hours gone; days: days before today).
  function trackerDoneByNow() {
    var unit = document.getElementById("tracker-unit").value;
    var v = document.getElementById(unit === "hours" ? "tracker-start-time" : "tracker-start-date").value;
    var o = parseTrackerArgs(v.replace("T", " "));
    if (!o.start) return 0;
    var now = new Date();
    var n = unit === "hours"
      ? Math.floor((now - o.start) / 3600e3)
      : Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - o.start) / 864e5);
    return Math.min(Math.max(n, 0), trackerLength());
  }

  // The tracker options row is shown only while the tracker preset is
  // picked. Hours take a date and time, days just a date; both default to
  // now until the user edits them (clearing one gives blank fields).
  function syncPresetOptions() {
    var key = document.getElementById("preset-select").value;
    document.getElementById("tracker-options").hidden = key !== "tracker";
    if (key === "tracker") syncTrackerPages();
    document.getElementById("mandala-options").hidden = key !== "mandala";
    document.getElementById("sudoku-options").hidden = key !== "sudoku";
    document.getElementById("yatzy-options").hidden = key !== "yatzy";
    document.getElementById("expenses-people").disabled = panelList("expenses-names").length >= 2;
    ["paper", "maze", "poster", "expenses", "code", "ice", "crossword", "filword", "opening", "chess", "decision", "wheel", "staff", "cornell", "storyboard"].forEach(function (k) {
      document.getElementById(k + "-options").hidden = key !== k;
    });
    document.getElementById("chess-fen").hidden = document.getElementById("chess-kind").value !== "fen";
    var posterPic = document.getElementById("poster-kind").value === "picture";
    document.getElementById("btn-poster-picture").hidden = !posterPic;
    document.getElementById("poster-fit-label").hidden = !posterPic;
    document.getElementById("btn-new-poster").hidden = posterPic;
    document.getElementById("ice-relation-other").hidden = document.getElementById("ice-relation").value !== "other";
    ["allergy", "conditions"].forEach(function (k) {
      document.getElementById("ice-" + k + "-text").hidden = document.getElementById("ice-" + k).value !== "yes";
    });
    syncApplyButton();
    document.getElementById("calendar-options").hidden = key !== "calendar";
    var calInput = CAL_PERIOD_INPUT[document.getElementById("cal-view").value];
    ["cal-month", "cal-year", "cal-date"].forEach(function (id) {
      document.getElementById(id).hidden = id !== calInput;
    });
    var hours = document.getElementById("tracker-unit").value === "hours";
    var timeInput = document.getElementById("tracker-start-time");
    var dateInput = document.getElementById("tracker-start-date");
    timeInput.hidden = !hours;
    dateInput.hidden = hours;
    document.getElementById("tracker-marks-text").textContent = t(hours ? "Day marks" : "Month marks");
    document.getElementById("btn-tracker-now").textContent = t(hours ? "Up to now" : "Up to today");
    var now = new Date();
    var today = now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
    if (!timeInput.dataset.touched) timeInput.value = today + "T" + pad2(now.getHours()) + ":" + pad2(now.getMinutes());
    if (!dateInput.dataset.touched) dateInput.value = today;
  }

  // Today as YYYY-MM-DD (local time).
  function todayIso() {
    var now = new Date();
    return now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
  }

  // --- Tables: markdown pipe tables ---
  //
  //   | Name | Qty |      <- header row, if the next line is a separator
  //   |:-----|----:|      <- optional; colons set the column alignment
  //   | Tea  | 2   |
  //
  // Without a separator line every row is a plain body row.

  var TABLE_SEP_RE = /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?$/;

  function splitTableRow(line) {
    return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(function (c) {
      return c.trim();
    });
  }

  function renderTable(lines) {
    var header = null;
    var aligns = [];
    var body = lines.map(splitTableRow);
    if (lines.length > 1 && TABLE_SEP_RE.test(lines[1].trim())) {
      header = body[0];
      aligns = body[1].map(function (c) {
        var left = c.charAt(0) === ":";
        var right = c.charAt(c.length - 1) === ":";
        return left && right ? "center" : right ? "right" : left ? "left" : "";
      });
      body = body.slice(2);
    }
    var cols = Math.max.apply(null, [header ? header.length : 0].concat(body.map(function (r) {
      return r.length;
    })));
    function row(cells, tag) {
      var html = "";
      for (var i = 0; i < cols; i++) {
        var style = aligns[i] ? ' style="text-align:' + aligns[i] + '"' : "";
        html += "<" + tag + style + ">" + inlineMd(escapeHtml(cells[i] || "")) + "</" + tag + ">";
      }
      return "<tr>" + html + "</tr>";
    }
    return (
      '<table class="md-table">' +
      (header ? "<thead>" + row(header, "th") + "</thead>" : "") +
      "<tbody>" + body.map(function (r) {
        return row(r, "td");
      }).join("") + "</tbody></table>"
    );
  }

  // --- Images: a line of its own holding "![caption][img-1]" (a picture
  // added to the booklet) or "![caption](https://...)" (a web address). ---

  var IMAGE_LINE_RE = /^!\[([^\]]*)\](?:\[([^\]]+)\]|\(([^)\s]+)\))$/;

  function imageSrc(ref) {
    if (images[ref]) return images[ref];
    if (/^(https?:\/\/|data:image\/)/i.test(ref)) return ref;
    return null;
  }

  function renderImage(match) {
    var src = imageSrc(match[2] || match[3]);
    if (!src) return null;
    var alt = escapeHtml(match[1]).replace(/"/g, "&quot;");
    return '<img class="md-img" src="' + escapeHtml(src).replace(/"/g, "&quot;") + '" alt="' + alt + '">';
  }

  // A checklist line: "[ ] task", "[x] done", also "- [ ] task" and an
  // empty "[ ]" (a box to fill in by hand).
  var CHECK_LINE_RE = /^(?:[-*]\s+)?\[([ xX]?)\](?:\s+(.*))?$/;
  // "{center}" or "{right}" at the start of a line: that line (a
  // paragraph line, heading, note or list item) is centered or flush right.
  var ALIGN_RE = /^\{(center|right)\}/;

  function alignClass(align) {
    return align ? ' class="al-' + align + '"' : "";
  }

  // Paragraphs, lists, tables, images and presets (no dividers).
  function renderBlocks(text) {
    var lines = text.split(/\r\n|\r|\n/);
    var htmlParts = [];
    var paraBuffer = [];
    var listBuffer = [];
    var listType = null;
    var tableBuffer = [];

    function flushTable() {
      if (tableBuffer.length) {
        htmlParts.push(renderTable(tableBuffer));
        tableBuffer = [];
      }
    }

    function flushPara() {
      if (paraBuffer.length) {
        var joined = paraBuffer
          .map(function (l) {
            return inlineMd(escapeHtml(l));
          })
          .join("<br>");
        htmlParts.push("<p" + alignClass(paraAlign) + ">" + joined + "</p>");
        paraBuffer = [];
      }
    }

    function flushList() {
      if (listBuffer.length && listType === "check") {
        htmlParts.push('<ul class="md-check">' + listBuffer.map(function (item) {
          return "<li" + alignClass(item.align) + '><span class="md-box' + (item.done ? " done" : "") + '"></span>' +
            inlineMd(escapeHtml(item.text)) + "</li>";
        }).join("") + "</ul>");
        listBuffer = [];
        listType = null;
      } else if (listBuffer.length) {
        var items = listBuffer
          .map(function (item) {
            return "<li" + alignClass(item.align) + ">" + inlineMd(escapeHtml(item.text)) + "</li>";
          })
          .join("");
        htmlParts.push("<" + listType + ">" + items + "</" + listType + ">");
        listBuffer = [];
        listType = null;
      }
    }

    // Blank lines in a row: the first ends a paragraph, every further one
    // (and one at the very start) adds an empty line of space.
    var emptyRun = 1;
    var paraAlign = "";

    lines.forEach(function (raw) {
      var line = raw.replace(/\s+$/, "");
      var alignMatch = ALIGN_RE.exec(line);
      var align = alignMatch ? alignMatch[1] : "";
      if (alignMatch) line = line.slice(alignMatch[0].length);
      var directive = DIRECTIVE_RE.exec(line.trim());
      if (line !== "" && !(directive && /^(size|turn|nonumber|nolines)$/i.test(directive[1]))) emptyRun = 0;
      if (/^\s*\|/.test(line)) {
        flushList();
        flushPara();
        tableBuffer.push(line);
        return;
      }
      flushTable();
      // "{{size large}}" sets the page's text size, "{{turn}}" turns the
      // page upside down, "{{nonumber}}" hides its number and "{{nolines}}"
      // its fold lines (renderCell); they print nothing.
      if (directive && /^(size|turn|nonumber|nolines)$/i.test(directive[1])) return;
      if (directive && DIRECTIVES[directive[1].toLowerCase()]) {
        flushList();
        flushPara();
        htmlParts.push(wyKeep(line, DIRECTIVES[directive[1].toLowerCase()](directive[2] || "")));
        return;
      }
      var imageMatch = IMAGE_LINE_RE.exec(line.trim());
      var image = imageMatch && renderImage(imageMatch);
      if (image) {
        flushList();
        flushPara();
        htmlParts.push(wyKeep(line, image));
        return;
      }
      // "# Heading" (also ## and ###) and "> note", for guides.
      // "***": a horizontal line across the page.
      if (/^\*{3,}$/.test(line.trim())) {
        flushList();
        flushPara();
        htmlParts.push(wyKeep(line, '<hr class="md-hr">'));
        return;
      }
      var headMatch = /^(#{1,3})\s+(.*)$/.exec(line);
      if (headMatch) {
        flushList();
        flushPara();
        htmlParts.push('<div class="md-h md-h' + headMatch[1].length + (align ? " al-" + align : "") + '">' + inlineMd(escapeHtml(headMatch[2])) + "</div>");
        return;
      }
      var noteMatch = /^>\s?(.*)$/.exec(line);
      if (noteMatch) {
        flushList();
        flushPara();
        htmlParts.push('<div class="md-note' + (align ? " al-" + align : "") + '">' + inlineMd(escapeHtml(noteMatch[1])) + "</div>");
        return;
      }
      var checkMatch = CHECK_LINE_RE.exec(line);
      var ulMatch = /^[-*]\s+(.*)$/.exec(line);
      var olMatch = /^\d+\.\s+(.*)$/.exec(line);
      if (checkMatch) {
        flushPara();
        if (listType !== "check") {
          flushList();
          listType = "check";
        }
        listBuffer.push({ done: /x/i.test(checkMatch[1]), text: checkMatch[2] || "", align: align });
      } else if (ulMatch) {
        flushPara();
        if (listType !== "ul") {
          flushList();
          listType = "ul";
        }
        listBuffer.push({ text: ulMatch[1], align: align });
      } else if (olMatch) {
        flushPara();
        if (listType !== "ol") {
          flushList();
          listType = "ol";
        }
        listBuffer.push({ text: olMatch[1], align: align });
      } else if (line === "") {
        flushList();
        flushPara();
        if (++emptyRun >= 2) htmlParts.push('<div class="md-gap"></div>');
      } else {
        flushList();
        if (paraBuffer.length && align !== paraAlign) flushPara();
        paraAlign = align;
        paraBuffer.push(line);
      }
    });
    flushTable();
    flushList();
    flushPara();
    return htmlParts.join("");
  }

  // Splits on "---" dividers into a CSS grid of equal-height bordered rows
  // — the same technique (grid-auto-rows + a border per item) that divides
  // the sheet itself into its 8 pages.
  function renderRowGrid(text) {
    var segments = [[]];
    text.split(/\r\n|\r|\n/).forEach(function (raw) {
      if (/^-{3,}$/.test(raw.replace(/\s+$/, ""))) {
        segments.push([]);
      } else {
        segments[segments.length - 1].push(raw);
      }
    });
    var rows = segments
      .map(function (segment) {
        return '<div class="row-cell">' + renderBlocks(segment.join("\n")) + "</div>";
      })
      .join("");
    return '<div class="row-grid">' + rows + "</div>";
  }

  function renderMarkdownLite(text) {
    var hasDivider = text.split(/\r\n|\r|\n/).some(function (line) {
      return /^-{3,}$/.test(line.replace(/\s+$/, ""));
    });
    return hasDivider ? renderRowGrid(text) : renderBlocks(text);
  }

  function printEl(side, name) {
    return document.getElementById("print-" + side + "-" + name);
  }

  function renderCell(side, name) {
    if (wyIs(side, name)) {
      var ta = cellEl(side, name);
      wyRender(ta.selectionStart, ta.selectionEnd);
      return;
    }
    paintCell(side, name, cellEl(side, name).value);
  }

  // Renders `src` (the page's text, or that text with the editor's cursor
  // marks in it) and syncs the page's classes with its text.
  function paintCell(side, name, src) {
    var text = cellEl(side, name).value;
    renderingSlot = { side: side, name: name };
    printEl(side, name).innerHTML = renderMarkdownLite(src);
    renderingSlot = null;
    printEl(side, name).classList.toggle("preset-page", !!presetPage(text));
    syncTextSize(side, name);
    syncTurn(side, name);
    cellEl(side, name).closest(".cell-inner").classList.toggle("no-number", NONUMBER_LINE_RE.test(text));
    syncEdges(side);
    scheduleHistoryCommit();
  }

  // "{{nolines}}" on its own line: the printed sheet has no dashed fold
  // lines around this page, on its side of the sheet (both pages sharing a
  // line drop it). For the A5 poster: you fold along the lines on the other
  // side, and the poster opens without lines across it.
  var NOLINES_LINE_RE = /^\s*\{\{\s*nolines\s*\}\}\s*$/im;
  var GRID_NAMES = ["A1", "A2", "B1", "B2", "C1", "C2", "D1", "D2"];

  function syncEdges(side) {
    var off = {};
    GRID_NAMES.forEach(function (n) { off[n] = {}; });
    GRID_NAMES.forEach(function (n) {
      if (!NOLINES_LINE_RE.test(cellEl(side, n).value)) return;
      var row = "ABCD".indexOf(n.charAt(0)), col = +n.charAt(1);
      ["top", "bottom", "left", "right"].forEach(function (e) { off[n][e] = true; });
      if (row > 0) off["ABCD".charAt(row - 1) + col].bottom = true;
      if (row < 3) off["ABCD".charAt(row + 1) + col].top = true;
      off[n.charAt(0) + (3 - col)][col === 1 ? "left" : "right"] = true;
    });
    GRID_NAMES.forEach(function (n) {
      var cell = cellEl(side, n).closest(".cell");
      ["top", "bottom", "left", "right"].forEach(function (e) {
        cell.classList.toggle("no-line-" + e, !!off[n][e]);
      });
    });
  }

  // "{{nonumber}}" on its own line: the page prints without its number and
  // the text gets that space, e.g. the A5 spread used as a poster.
  var NONUMBER_LINE_RE = /^\s*\{\{\s*nonumber\s*\}\}\s*$/im;

  // --- Upside-down pages: a "{{turn}}" line turns the printed page 180
  // degrees (the text being typed stays upright). It's for the A5 spread
  // inside the booklet, where pages 11 and 16 face the other way: the View
  // panel's checkbox puts the line on both. A poster page turns itself.
  var TURN_LINE_RE = /^\s*\{\{\s*turn\s*\}\}\s*$/i;

  function hasTurnLine(text) {
    return (text || "").split(/\r?\n/).some(function (l) { return TURN_LINE_RE.test(l); });
  }

  function syncTurn(side, name) {
    var text = cellEl(side, name).value;
    cellEl(side, name).closest(".cell-inner").classList.toggle("turned", hasTurnLine(text) && presetKeyOf(text) !== "poster");
    syncSpreadTurn();
  }

  // The checkbox is on when 11 and 16 are turned; turning it on also
  // turns 9 and 10, so the whole unfolded back side reads the right way up.
  var SPREAD_TURN_PAGES = ["11", "16"];
  var SPREAD_TURN_ALL = ["11", "16", "9", "10"];

  // With the A5 spread on, the printed numbers follow the way the booklet
  // is read: 1-8 as a booklet, then the spread (11, 16, 12, 15 print as
  // 9-12), and the pages you only see by unfolding the sheet last (10, 9,
  // 13, 14 print as 13-16). Unfolded and turned with the spread's top up,
  // the back side reads
  //   9 13 14 10
  //  11 15 16 12
  // Only the shown numbers change: the .md file, the booklets and the
  // presets keep the sheet's own numbers.
  var SPREAD_NUMBERS = { "11": 9, "16": 10, "12": 11, "15": 12, "10": 13, "9": 14, "13": 15, "14": 16 };
  var spreadNumbers = false;

  // The number a page shows (its label, the panel heading, messages).
  function shownPage(slot) {
    var n = PAGE_NUMBERS[slot.side][slot.name];
    return spreadNumbers && SPREAD_NUMBERS[n] ? SPREAD_NUMBERS[n] : n;
  }

  // The View panel's checkbox shows whether both pages are turned.
  function syncSpreadTurn() {
    var box = document.getElementById("spread-turn");
    if (!box) return;
    box.checked = SPREAD_TURN_PAGES.every(function (n) {
      var slot = PAGE_TO_SLOT[n];
      return hasTurnLine(cellEl(slot.side, slot.name).value);
    });
    if (box.checked === spreadNumbers && document.body.dataset.spreadSynced) return;
    document.body.dataset.spreadSynced = "1";
    spreadNumbers = box.checked;
    var back = document.querySelector(".sheet-group.back");
    if (back) back.classList.toggle("spread-numbers", spreadNumbers);
    SLOTS.forEach(function (slot) {
      var label = cellEl(slot.side, slot.name).closest(".cell-inner").querySelector(".cell-label");
      if (label) label.textContent = shownPage(slot);
    });
    if (selected) document.getElementById("preset-target").textContent = "· " + pageLabel(selected);
  }

  // The ready-made booklets were laid out at 7.4pt, the normal size before
  // it became 8pt: their pages keep it with a {{size 7.4}} line (a page
  // with a size of its own keeps that).
  function withOldTextSize(pages) {
    var out = {};
    Object.keys(pages).forEach(function (n) {
      var text = pages[n] || "";
      var sized = text.split(/\r?\n/).some(function (l) { return SIZE_LINE_RE.test(l); });
      out[n] = !text.trim() || sized ? text : "{{size 7.4}}\n" + text;
    });
    return out;
  }

  // A page-number -> text table made before 9 and 10 turned with the A5
  // spread (the booklets, older .md files: {{turn}} on 11 and 16 only):
  // 9 and 10 swap places and turn, so their texts keep their shown
  // numbers (13 and 14) and the unfolded sheet reads the right way up.
  function withSpreadBack(pages) {
    var turned = function (n) { return hasTurnLine(pages[n]); };
    if (!turned("11") || !turned("16") || turned("9") || turned("10")) return pages;
    var out = {};
    Object.keys(pages).forEach(function (n) { out[n] = pages[n]; });
    out["9"] = withTurn((pages["10"] || "").replace(/\r\n/g, "\n"), true);
    out["10"] = withTurn((pages["9"] || "").replace(/\r\n/g, "\n"), true);
    return out;
  }

  // The A5 spread mode an exported .md file was made in: "on", "off", or
  // "" for files without the line (older ones, hand-written ones), where
  // the {{turn}} lines on 11 and 16 alone say it.
  function spreadModeOf(text) {
    var m = /<!--\s*foldlet:\s*a5-spread\s*=\s*(on|off)\s*-->/i.exec(text);
    return m ? m[1].toLowerCase() : "";
  }

  // Pages as the file's mode says: on puts {{turn}} on 9, 10, 11 and 16,
  // off takes it off them (when the file has both 11 and 16 turned, which
  // would switch the spread on). The texts stay on their pages.
  function withSpreadMode(pages, mode) {
    if (!mode) return pages;
    var turned = function (n) { return hasTurnLine(pages[n]); };
    if (mode === "off" && !SPREAD_TURN_PAGES.every(turned)) return pages;
    var out = {};
    Object.keys(pages).forEach(function (n) { out[n] = pages[n]; });
    SPREAD_TURN_ALL.forEach(function (n) {
      out[n] = withTurn((pages[n] || "").replace(/\r\n/g, "\n"), mode === "on");
    });
    return out;
  }

  // The page's own text, without its {{turn}} line: a page with only that
  // line (the A5 spread puts it there) counts as empty, and keeps it when
  // a preset is put on it or it is cleared.
  function ownText(text) {
    return withTurn(text || "", false).trim();
  }

  // text with its {{turn}} line put at the top (on) or taken out.
  function withTurn(text, on) {
    var rest = text.split("\n").filter(function (l) { return !TURN_LINE_RE.test(l); }).join("\n");
    return on ? "{{turn}}" + (rest ? "\n" : "") + rest : rest;
  }

  // Turning the spread on or off keeps each page's text under the number
  // the user sees: the text of page 9 goes to the sheet's page 11 (shown
  // as 9 with the box on), and back when it is turned off. The selected
  // page moves with its text.
  function setSpreadTurn(on) {
    var texts = {};
    Object.keys(SPREAD_NUMBERS).forEach(function (n) {
      var slot = PAGE_TO_SLOT[n];
      texts[n] = withTurn(cellEl(slot.side, slot.name).value, false);
    });
    var selNum = String(PAGE_NUMBERS[selected.side][selected.name]);
    var moveSel = null;
    Object.keys(SPREAD_NUMBERS).forEach(function (n) {
      var from = String(SPREAD_NUMBERS[n]);
      var slot = PAGE_TO_SLOT[n];
      if (on) {
        // sheet page n is shown as SPREAD_NUMBERS[n]: it gets that page's text
        cellEl(slot.side, slot.name).value = texts[from];
        if (from === selNum) moveSel = slot;
      } else {
        var back = PAGE_TO_SLOT[from];
        cellEl(back.side, back.name).value = texts[n];
        if (n === selNum) moveSel = back;
      }
    });
    SPREAD_TURN_ALL.forEach(function (n) {
      var ta = cellEl(PAGE_TO_SLOT[n].side, PAGE_TO_SLOT[n].name);
      ta.value = withTurn(ta.value, on);
    });
    renderAllCells();
    if (moveSel) selectPage(moveSel.side, moveSel.name);
  }

  // --- Text size: a "{{size 14}}" line anywhere on the page, in points,
  // any number (normal size has no line). The older "{{size small|large|
  // huge}}" still works. It sets the size on the page, so the text being
  // typed has the same size as the printed one; presets keep theirs.
  var TEXT_SIZES = ["small", "large", "huge"];
  // The sizes in points: normal (2.6 mm) and the three named ones.
  var TEXT_SIZE_PT = { "": 8, small: 6, large: 9.6, huge: 13 };
  var SIZE_LINE_RE = /^\s*\{\{\s*size(?:\s+([a-z0-9.,]*))?\s*\}\}\s*$/i;

  // "small", "large", "huge", a number of points as text, or "" (normal).
  function textSizeOf(text) {
    var size = "";
    (text || "").split(/\r?\n/).forEach(function (l) {
      var m = SIZE_LINE_RE.exec(l);
      if (!m) return;
      var v = (m[1] || "").toLowerCase().replace(/pt$/, "").replace(",", ".");
      if (TEXT_SIZES.indexOf(v) !== -1) size = v;
      else if (parseFloat(v) > 0) size = String(parseFloat(v));
    });
    return size;
  }

  function textSizePt(size) {
    return TEXT_SIZE_PT.hasOwnProperty(size) ? TEXT_SIZE_PT[size] : parseFloat(size);
  }

  function syncTextSize(side, name) {
    var size = textSizeOf(cellEl(side, name).value);
    var inner = cellEl(side, name).closest(".cell-inner");
    TEXT_SIZES.forEach(function (s) {
      inner.classList.toggle("text-" + s, s === size);
    });
    var custom = !!size && TEXT_SIZES.indexOf(size) === -1;
    inner.classList.toggle("text-custom", custom);
    if (custom) inner.style.setProperty("--text-size", size + "pt");
    else inner.style.removeProperty("--text-size");
  }

  // The − / + buttons and the arrow keys: small steps for small text,
  // bigger ones for big text.
  function stepTextSize(pt, dir) {
    var step = pt < 4 ? 0.25 : pt < 12 ? 0.5 : pt < 24 ? 1 : pt < 48 ? 2 : pt < 96 ? 6 : pt < 240 ? 12 : 24;
    if (dir < 0 && pt - step <= 0) return Math.round(pt / 2 * 100) / 100 || pt;
    // Onto the step's grid first (9.6 + 0.5 -> 10).
    var next = dir > 0 ? Math.floor(pt / step + 1e-9) * step + step : Math.ceil(pt / step - 1e-9) * step - step;
    return Math.round(next * 100) / 100;
  }

  // The Format panel's size field: replaces the page's size line (or
  // removes it for normal size), putting the new one at the top.
  function setTextSize(size) {
    var slot = selectedSlot();
    var ta = cellEl(slot.side, slot.name);
    var rest = ta.value.split("\n").filter(function (l) {
      return !SIZE_LINE_RE.test(l);
    }).join("\n");
    ta.value = (size ? "{{size " + size + "}}" + (rest ? "\n" : "") : "") + rest;
    renderCell(slot.side, slot.name);
  }

  function renderAllCells() {
    SLOTS.forEach(function (slot) {
      renderCell(slot.side, slot.name);
    });
    syncPresetSelect();
  }

  // --- History: Back (Ctrl+Z) and Forward (Ctrl+Y / Ctrl+Shift+Z) over the
  // pages' text. Every change that re-renders pages (a preset, Del, a swap,
  // the poster, a challenge over several pages, Import MD, Clear all, the
  // end of typing on a page) schedules a commit; everything one action
  // changes lands before it runs, so the action is one step. Typing inside
  // an open page keeps the browser's own Ctrl+Z, and becomes one step once
  // the page is closed.
  var HISTORY_MAX = 100;
  var editHistory = { back: [], forward: [], last: null, timer: 0 };

  function pageState() {
    return SLOTS.map(function (slot) {
      return cellEl(slot.side, slot.name).value;
    });
  }

  function sameState(a, b) {
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function scheduleHistoryCommit() {
    if (editHistory.timer) return;
    editHistory.timer = setTimeout(function () {
      editHistory.timer = 0;
      commitHistory();
    }, 0);
  }

  function commitHistory() {
    if (currentEditingSlot) return;
    var now = pageState();
    if (!editHistory.last) {
      editHistory.last = now;
      return;
    }
    if (sameState(now, editHistory.last)) return;
    editHistory.back.push(editHistory.last);
    if (editHistory.back.length > HISTORY_MAX) editHistory.back.shift();
    editHistory.forward = [];
    editHistory.last = now;
    syncHistoryButtons();
  }

  // Puts the pages back to `state` and selects the first page that changed,
  // so you see what came back.
  function restoreState(state) {
    var before = pageState();
    editHistory.last = state;
    var first = null;
    SLOTS.forEach(function (slot, i) {
      if (before[i] !== state[i] && !first) first = slot;
      cellEl(slot.side, slot.name).value = state[i];
    });
    SLOTS.forEach(function (slot) {
      renderCell(slot.side, slot.name);
    });
    if (first) selectPage(first.side, first.name);
    syncPresetSelect();
    syncHistoryButtons();
  }

  function historyBack() {
    commitHistory();
    if (!editHistory.back.length) return;
    editHistory.forward.push(editHistory.last);
    restoreState(editHistory.back.pop());
  }

  function historyForward() {
    commitHistory();
    if (!editHistory.forward.length) return;
    editHistory.back.push(editHistory.last);
    restoreState(editHistory.forward.pop());
  }

  function syncHistoryButtons() {
    var back = document.getElementById("btn-undo");
    var fwd = document.getElementById("btn-redo");
    if (back) back.disabled = !editHistory.back.length;
    if (fwd) fwd.disabled = !editHistory.forward.length;
  }

  // --- Edit/render toggle: a cell shows its rendered view by default; the
  // raw-markdown textarea appears only for the one cell currently being
  // edited. `currentEditingSlot` plus a capture-phase document click
  // listener (below) are the primary mechanism, not focus/blur: the
  // rendered view is a plain non-focusable div, and blur is unreliable in
  // some embedding contexts. focus/blur are still wired up too, so
  // keyboard-driven focus changes (Tab) behave correctly in a normal
  // browser tab.

  var currentEditingSlot = null;

  function enterEditMode(side, name) {
    currentEditingSlot = { side: side, name: name };
    // The page you click becomes the target of the Preset panel too.
    selectPage(side, name);
    syncPresetSelect();
    cellEl(side, name).closest(".cell-inner").classList.add("editing");
  }

  function exitEditMode(side, name) {
    if (wyIs(side, name)) wyClose();
    if (currentEditingSlot && currentEditingSlot.side === side && currentEditingSlot.name === name) {
      currentEditingSlot = null;
    }
    renderCell(side, name);
    cellEl(side, name).closest(".cell-inner").classList.remove("editing");
    syncPresetSelect();
  }

  // The rendered view is a plain, non-focusable div, so a click on it can't
  // trigger the textarea's own focus event the way a click on the textarea
  // itself would. Show the textarea first, then focus it explicitly.
  function focusCellForEditing(side, name, opts) {
    opts = opts || {};
    if (wyIs(side, name)) return;
    if (!opts.asText && wyAllowed(side, name)) {
      wyOpen(side, name, opts.x, opts.y);
      return;
    }
    if (wy) exitEditMode(wy.side, wy.name);
    enterEditMode(side, name);
    cellEl(side, name).focus();
  }

  // --- Typing on the page itself (WYSIWYG). A click on a page with your
  // own text makes its printed view editable (contenteditable), so you see
  // the page as it prints while you type. The page's markdown stays the
  // source of truth: every change is turned back into markdown (wyMd), and
  // Enter, the Format buttons, paste and Ctrl+Z work on the markdown with
  // the existing textarea functions, then the page is rendered again with
  // the cursor put back (wyOp). The cursor travels through the markdown as
  // two private-use marks, WY_A (start) and WY_B (end).
  //
  // Pages that keep the plain-text editor: preset pages, upside-down pages
  // ({{turn}}, typed upright), "Edit as text" in the Preset panel and the
  // View panel's "Edit pages as text" box.

  var WY_A = "", WY_B = "", ZWSP = "​";
  var wy = null; // the open editor: { side, name, root, undo, redo, before, typing, timer }
  var wyRendering = false;
  var WY_HIDDEN_RE = /^\s*\{\{\s*(?:size|turn|nonumber|nolines)\b[^}]*\}\}\s*$/i;

  function wyIs(side, name) {
    return !!wy && wy.side === side && wy.name === name;
  }

  function wyAllowed(side, name) {
    var box = document.getElementById("edit-as-text");
    var text = cellEl(side, name).value;
    return !(box && box.checked) && !presetPage(text);
  }

  // A preset, picture or image in the editor: kept whole, with its line.
  function wyKeep(line, html) {
    if (!wyRendering) return html;
    return '<div class="wy-tmp" data-md="' + escapeHtml(line.trim()).replace(/"/g, "&quot;") + '">' + html + "</div>";
  }

  // Takes the wrappers out again (they'd break the layout's "> child"
  // rules): a hidden mark with the line, then the parts, not editable.
  function wyUnwrap(root) {
    Array.prototype.slice.call(root.querySelectorAll(".wy-tmp")).forEach(function (tmp) {
      var parent = tmp.parentNode;
      var mark = document.createElement("span");
      mark.className = "wy-raw";
      mark.hidden = true;
      mark.setAttribute("contenteditable", "false");
      mark.setAttribute("data-md", tmp.getAttribute("data-md"));
      parent.insertBefore(mark, tmp);
      while (tmp.firstChild) {
        var c = tmp.firstChild;
        if (c.nodeType === 3 && c.nodeValue.trim()) {
          var span = document.createElement("span");
          tmp.replaceChild(span, c);
          span.appendChild(c);
          c = span;
        }
        if (c.nodeType !== 1) {
          tmp.removeChild(c);
          continue;
        }
        c.setAttribute("contenteditable", "false");
        c.setAttribute("data-wy-part", "");
        parent.insertBefore(c, tmp);
      }
      parent.removeChild(tmp);
    });
  }

  // --- The editor's DOM back to markdown ---

  function wyInline(node) {
    var out = "";
    Array.prototype.forEach.call(node.childNodes, function (c) {
      if (c.nodeType === 3) {
        out += c.nodeValue.replace(/ /g, " ");
        return;
      }
      if (c.nodeType !== 1 || c.classList.contains("md-box") || c.hasAttribute("data-wy-part")) return;
      if (c.classList.contains("wy-raw")) return;
      var tag = c.tagName;
      var ink = /(?:^|\s)ink-([a-z]+)/.exec(c.className || "");
      var inner;
      if (tag === "BR") out += "\n";
      else if (tag === "CODE") out += "`" + c.textContent + "`";
      else if (tag === "KBD") out += "[[" + c.textContent + "]]";
      else if (tag === "STRONG" || tag === "B") out += wyMarks("**", wyInline(c), "**");
      else if (tag === "EM" || tag === "I") out += wyMarks("*", wyInline(c), "*");
      else if (ink && COLORS.indexOf(ink[1]) !== -1) out += wyMarks("{" + ink[1] + "}", wyInline(c), "{/" + ink[1] + "}");
      else {
        inner = wyInline(c);
        // A block the browser made inside a paragraph is a line of its own.
        if (/^(DIV|P|LI)$/.test(tag) && out && !/\n$/.test(out)) out += "\n";
        out += inner;
      }
    });
    return out;
  }

  // Marks around nothing (only the cursor) are left out.
  function wyMarks(open, inner, close) {
    var bare = inner.replace(/[​]/g, "");
    if (!bare.trim()) return inner;
    // Spaces at the edges stay outside the marks.
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner);
    return m[1] + open + m[2] + close + m[3];
  }

  // A paragraph: lines kept; a <br> the browser leaves at the end is not
  // a line.
  function wyPara(el) {
    var s = wyInline(el);
    var last = el.lastChild;
    if (last && last.nodeType === 1 && last.tagName === "BR") s = s.replace(/\n$/, "");
    return s;
  }

  function wyOneLine(el) {
    return wyInline(el).replace(/\n+$/, "").replace(/\n/g, " ");
  }

  function wyTable(table) {
    var rows = [];
    function cells(tr) {
      return Array.prototype.map.call(tr.cells, function (c) {
        return wyOneLine(c).trim();
      });
    }
    function row(list) {
      return "| " + list.join(" | ") + " |";
    }
    var head = table.tHead && table.tHead.rows[0];
    if (head) {
      rows.push(row(cells(head)));
      rows.push("|" + Array.prototype.map.call(head.cells, function (c) {
        var a = c.style.textAlign;
        return a === "center" ? ":---:" : a === "right" ? "---:" : a === "left" ? ":---" : "---";
      }).join("|") + "|");
    }
    Array.prototype.forEach.call(table.tBodies, function (body) {
      Array.prototype.forEach.call(body.rows, function (tr) {
        rows.push(row(cells(tr)));
      });
    });
    return rows.join("\n");
  }

  // "{center}" / "{right}" for a block the page shows aligned.
  function wyAlign(el) {
    var m = /(?:^|\s)al-(center|right)(?:\s|$)/.exec(el.className || "");
    return m ? "{" + m[1] + "}" : "";
  }

  var WY_INLINE_TAGS = /^(B|STRONG|I|EM|SPAN|CODE|KBD|BR|FONT|A|U|S|SUB|SUP|MARK|SMALL)$/;

  function wyBlocks(container) {
    var out = [];
    var prev = null;
    var run = [];
    var gaps = 0;
    function push(md, kind) {
      // Two blocks of a kind that would run together get a blank line;
      // after n empty lines of space (.md-gap), n + 1 blank lines.
      if (gaps) out.push(new Array(gaps + (out.length ? 3 : 1)).join("\n"));
      else if (out.length) out.push(kind === prev && /^(p|ul|ol|check|table)$/.test(kind) ? "\n\n" : "\n");
      gaps = 0;
      out.push(md);
      prev = kind;
    }
    function flush() {
      if (!run.length) return;
      var holder = document.createElement("p");
      run.forEach(function (n) {
        holder.appendChild(n.cloneNode(true));
      });
      run = [];
      if (holder.textContent || holder.querySelector("br")) push(wyPara(holder), "p");
    }
    Array.prototype.forEach.call(container.childNodes, function (c) {
      if (c.nodeType === 3) {
        run.push(c);
        return;
      }
      if (c.nodeType !== 1) return;
      if (c.classList.contains("wy-raw")) {
        flush();
        push(c.getAttribute("data-md"), "raw");
        return;
      }
      if (c.hasAttribute("data-wy-part")) return;
      if (c.classList.contains("md-gap") && !c.textContent.replace(/[​]/g, "")) {
        flush();
        gaps++;
        return;
      }
      var tag = c.tagName;
      if (WY_INLINE_TAGS.test(tag)) {
        run.push(c);
        return;
      }
      flush();
      var level = /(?:^|\s)md-h([1-3])/.exec(c.className || "");
      var al = wyAlign(c);
      if (tag === "P") {
        push(al ? wyPara(c).split("\n").map(function (l) {
          return l.replace(/\u200b/g, "") ? al + l : l;
        }).join("\n") : wyPara(c), "p");
      } else if (level) {
        var h = wyOneLine(c);
        push(h.replace(/[\s]/g, "") ? al + new Array(+level[1] + 1).join("#") + " " + h : h, "h");
      } else if (c.classList.contains("md-note")) push(al + "> " + wyOneLine(c), "note");
      else if (tag === "UL" || tag === "OL") {
        var check = c.classList.contains("md-check");
        var kind = check ? "check" : tag === "OL" ? "ol" : "ul";
        var n = 0;
        var items = Array.prototype.filter.call(c.children, function (li) {
          return li.tagName === "LI";
        }).map(function (li) {
          n++;
          var box = li.querySelector(".md-box");
          var marker = check ? (box && box.classList.contains("done") ? "[x] " : "[ ] ") : tag === "OL" ? n + ". " : "- ";
          return wyAlign(li) + marker + wyOneLine(li);
        });
        if (items.length) push(items.join("\n"), kind);
      } else if (tag === "TABLE") push(wyTable(c), "table");
      else if (c.classList.contains("row-grid")) {
        push(Array.prototype.map.call(c.children, function (cell) {
          return wyBlocks(cell);
        }).join("\n---\n"), "grid");
      } else if (tag === "IMG") {
        // A picture not from the page's text: nothing to keep.
      } else if (c.querySelector("p, ul, ol, table, div")) push(wyBlocks(c), "mix");
      else push(wyPara(c), "p");
    });
    flush();
    // Space left at the end: n empty lines.
    if (gaps) out.push(new Array(gaps + (out.length ? 2 : 0)).join("\n"));
    return out.join("");
  }

  // The page's markdown: its hidden lines ({{size}} and the like, which
  // print nothing) first, then the editor's contents.
  function wyMd(root) {
    var hidden = cellEl(wy.side, wy.name).value.split(/\r?\n/).filter(function (l) {
      return WY_HIDDEN_RE.test(l);
    });
    var body = wyBlocks(root).replace(/​/g, "");
    return hidden.concat(body ? [body] : []).join("\n");
  }

  // --- The cursor between the DOM and the markdown ---

  function wyPath(root, node) {
    var path = [];
    while (node !== root) {
      path.unshift(Array.prototype.indexOf.call(node.parentNode.childNodes, node));
      node = node.parentNode;
    }
    return path;
  }

  function wyByPath(root, path) {
    var node = root;
    path.forEach(function (i) {
      node = node.childNodes[i];
    });
    return node;
  }

  function wyPutMark(node, offset, ch) {
    if (!node) return;
    if (node.nodeType === 3) node.nodeValue = node.nodeValue.slice(0, offset) + ch + node.nodeValue.slice(offset);
    else node.insertBefore(document.createTextNode(ch), node.childNodes[offset] || null);
  }

  // { md, start, end }: the editor's markdown and where its selection is.
  // Works on a copy, so typing (an input method) isn't disturbed.
  function wySel() {
    var root = wy.root;
    var clone = root.cloneNode(true);
    var sel = window.getSelection();
    var marked = false;
    if (sel.rangeCount) {
      var r = sel.getRangeAt(0);
      if (root.contains(r.startContainer) && root.contains(r.endContainer)) {
        marked = true;
        var sp = wyPath(root, r.startContainer), ep = wyPath(root, r.endContainer);
        wyPutMark(wyByPath(clone, ep), r.endOffset, WY_B);
        wyPutMark(wyByPath(clone, sp), r.startOffset, WY_A);
      }
    }
    var md = wyMd(clone);
    if (!marked) return { md: md, start: md.length, end: md.length };
    var a = md.indexOf(WY_A);
    md = md.replace(WY_A, "");
    var b = md.indexOf(WY_B);
    md = md.replace(WY_B, "");
    if (a < 0) a = b < 0 ? md.length : b;
    if (b < a) b = a;
    return { md: md, start: a, end: b };
  }

  // Where a cursor mark can sit in the markdown without changing what the
  // line is: after a list marker or "# ", not inside a preset line.
  function wyPlace(md, pos) {
    var lineStart = md.lastIndexOf("\n", pos - 1) + 1;
    var lineEnd = md.indexOf("\n", pos);
    if (lineEnd === -1) lineEnd = md.length;
    var line = md.slice(lineStart, lineEnd);
    var t = line.trim();
    if (WY_HIDDEN_RE.test(line) || DIRECTIVE_RE.test(t) || IMAGE_LINE_RE.test(t) || /^-{3,}$/.test(t) || /^\*{3,}$/.test(t) ||
        (/^\|/.test(t) && TABLE_SEP_RE.test(t))) {
      return { pos: lineEnd, newline: true };
    }
    var prefix = /^(?:\{(?:center|right)\})?\s*(?:#{1,3}\s+|>\s?|(?:[-*]\s+)?\[[ xX]?\](?:\s+|$)|[-*]\s+|\d+\.\s+|\|\s*)?/.exec(line)[0].length;
    if (pos - lineStart < prefix) pos = lineStart + prefix;
    // In a table row, inside its last cell rather than after the last "|".
    var lastBar = line.lastIndexOf("|");
    if (/^\|/.test(t) && lastBar > line.indexOf("|") && pos > lineStart + lastBar) {
      pos = lineStart + lastBar;
      while (pos > lineStart + prefix && md.charAt(pos - 1) === " ") pos--;
    }
    return { pos: pos };
  }

  // Renders the open page; with start/end, puts the selection there.
  function wyRender(start, end) {
    var side = wy.side, name = wy.name;
    var md = cellEl(side, name).value;
    var src = md;
    if (start != null) {
      var a = wyPlace(md, Math.min(start, md.length));
      var b = wyPlace(md, Math.min(end, md.length));
      if (a.newline || b.newline || a.pos >= b.pos) {
        var p = b.newline ? b : a;
        src = md.slice(0, p.pos) + (p.newline ? "\n" : "") + WY_A + md.slice(p.pos);
      } else {
        src = md.slice(0, a.pos) + WY_A + md.slice(a.pos, b.pos) + WY_B + md.slice(b.pos);
      }
    }
    wyRendering = true;
    try {
      paintCell(side, name, src);
    } finally {
      wyRendering = false;
    }
    wyUnwrap(wy.root);
    if (start != null) wyFindMarks();
  }

  // Finds the cursor marks in the rendered page, takes them out and
  // selects between them.
  function wyFindMarks() {
    var walker = document.createTreeWalker(wy.root, NodeFilter.SHOW_TEXT, null, false);
    var a = null, b = null, n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue.indexOf(WY_A) !== -1) a = n;
      if (n.nodeValue.indexOf(WY_B) !== -1) b = n;
    }
    function take(node, ch) {
      var i = node.nodeValue.indexOf(ch);
      node.nodeValue = node.nodeValue.slice(0, i) + node.nodeValue.slice(i + 1);
      return i;
    }
    var range = document.createRange();
    if (!a) {
      wyCaretAtEnd();
      return;
    }
    var bOff = b ? take(b, WY_B) : -1;
    var aOff = take(a, WY_A);
    if (b === a && bOff > aOff) bOff--;
    // An empty line keeps a zero-width space, or the cursor can't sit there.
    [a, b].forEach(function (node) {
      if (node && !node.nodeValue) node.nodeValue = ZWSP;
    });
    if (a.nodeValue === ZWSP) aOff = 1;
    range.setStart(a, aOff);
    if (b) range.setEnd(b, b.nodeValue === ZWSP ? 1 : bOff);
    else range.collapse(true);
    wySelect(range);
  }

  function wySelect(range) {
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function wyCaretAtEnd() {
    var ta = cellEl(wy.side, wy.name);
    wyRender(ta.value.length, ta.value.length);
  }

  // --- Opening and closing ---

  function wyRangeAt(x, y) {
    if (document.caretRangeFromPoint) return document.caretRangeFromPoint(x, y);
    if (document.caretPositionFromPoint) {
      var p = document.caretPositionFromPoint(x, y);
      if (!p) return null;
      var r = document.createRange();
      r.setStart(p.offsetNode, p.offset);
      r.collapse(true);
      return r;
    }
    return null;
  }

  function wyOpen(side, name, x, y) {
    // A page's textarea that still has focus would close this editor with
    // its blur later on; let it go first.
    var active = document.activeElement;
    if (active && active.tagName === "TEXTAREA" && active.classList.contains("cell-content")) active.blur();
    if (currentEditingSlot) exitEditMode(currentEditingSlot.side, currentEditingSlot.name);
    var root = printEl(side, name);
    currentEditingSlot = { side: side, name: name };
    selectPage(side, name);
    syncPresetSelect();
    wy = { side: side, name: name, root: root, undo: [], redo: [], before: null, typing: false, timer: 0 };
    root.closest(".cell-inner").classList.add("editing", "wysiwyg");
    root.setAttribute("contenteditable", "true");
    wyRender(null, null);
    root.focus({ preventScroll: true });
    if (!wy) return;
    // The cursor goes where you clicked, if that's text you can edit.
    var r = x != null ? wyRangeAt(x, y) : null;
    var node = r && r.startContainer;
    var el = node && (node.nodeType === 1 ? node : node.parentNode);
    if (node && node.nodeType === 3 && root.contains(node) && !el.closest("[data-wy-part]")) wySelect(r);
    else wyCaretAtEnd();
    wy.before = wySel();
  }

  function wyClose() {
    // Taking contenteditable off a focused page fires its blur, which can
    // close the editor again (wy = null) before this returns: keep root.
    var root = wy.root;
    clearTimeout(wy.timer);
    wy = null;
    root.removeAttribute("contenteditable");
    root.closest(".cell-inner").classList.remove("wysiwyg");
  }

  // Puts the editor's markdown and selection into the page's textarea;
  // `undoable` makes it a step of the editor's Ctrl+Z.
  function wySyncText(undoable) {
    var ta = cellEl(wy.side, wy.name);
    var s = wySel();
    wyEndTyping();
    if (undoable) {
      wy.undo.push(s);
      wy.redo = [];
    }
    ta.value = s.md;
    ta.setSelectionRange(s.start, s.end);
    return s;
  }

  // Runs fn(textarea) on the page's markdown, then renders it again.
  function wyOp(fn) {
    var ta = cellEl(wy.side, wy.name);
    var s = wySyncText(true);
    fn(ta);
    if (!wy) return;
    if (ta.value === s.md) wy.undo.pop();
    renderCell(wy.side, wy.name);
    wy.before = { md: ta.value, start: ta.selectionStart, end: ta.selectionEnd };
  }

  function wyEndTyping() {
    if (!wy.typing) return;
    clearTimeout(wy.timer);
    wy.typing = false;
  }

  // Typing: the markdown follows; a burst of typing is one Ctrl+Z step.
  function wyTyped() {
    if (!wy.typing) {
      wy.undo.push(wy.before);
      wy.redo = [];
      wy.typing = true;
    }
    cellEl(wy.side, wy.name).value = wyMd(wy.root);
    clearTimeout(wy.timer);
    wy.timer = setTimeout(function () {
      if (!wy) return;
      wy.typing = false;
      wy.before = wySel();
    }, 800);
  }

  function wyUndo(redo) {
    var from = redo ? wy.redo : wy.undo;
    var to = redo ? wy.undo : wy.redo;
    wyEndTyping();
    if (!from.length) return;
    to.push(wySel());
    var st = from.pop();
    var ta = cellEl(wy.side, wy.name);
    ta.value = st.md;
    ta.setSelectionRange(st.start, st.end);
    renderCell(wy.side, wy.name);
    wy.before = st;
  }

  // Enter: a new line in the markdown; at the end of a list item, the next
  // item (continueList). Shift+Enter: just a new line.
  // The marks still open at the end of `text` (one line), innermost last:
  // "{red}", "**", "*". Code spans don't count.
  function wyOpenMarks(text) {
    var stack = [];
    var re = /`[^`]*`|\{\/?([a-z]+)\}|\*\*|\*/g;
    var m;
    while ((m = re.exec(text))) {
      var tok = m[0];
      if (tok.charAt(0) === "`") continue;
      if (m[1]) {
        if (COLORS.indexOf(m[1]) === -1) continue;
        if (tok.charAt(1) === "/") {
          var i = stack.lastIndexOf("{" + m[1] + "}");
          if (i !== -1) stack.splice(i, 1);
        } else stack.push(tok);
      } else {
        var j = stack.lastIndexOf(tok);
        if (j !== -1) stack.splice(j, 1);
        else stack.push(tok);
      }
    }
    return stack;
  }

  function wyCloser(mark) {
    return mark.charAt(0) === "{" ? "{/" + mark.slice(1) : mark;
  }

  function wyEnter(shift) {
    return function (ta) {
      // A new line inside colored, bold or italic text would break its
      // marks: right before the closing marks the cursor steps past them;
      // in the middle the marks are closed here and opened again on the
      // new line.
      var reopen = "";
      var lv = ta.value;
      var lineAlign = (ALIGN_RE.exec(lv.slice(lv.lastIndexOf("\n", ta.selectionStart - 1) + 1)) || [""])[0];
      if (ta.selectionStart === ta.selectionEnd) {
        var v = ta.value, pos = ta.selectionStart;
        var open = wyOpenMarks(v.slice(v.lastIndexOf("\n", pos - 1) + 1, pos));
        while (open.length && v.slice(pos).indexOf(wyCloser(open[open.length - 1])) === 0) {
          pos += wyCloser(open.pop()).length;
        }
        // Right after opening marks (nothing in them yet) the marks move
        // to the new line: closing them here would leave an empty pair,
        // and "****" alone on a line is a horizontal line.
        var moved = "";
        while (open.length && v.slice(0, pos).slice(-open[open.length - 1].length) === open[open.length - 1]) {
          var mk = open.pop();
          moved = mk + moved;
          pos -= mk.length;
        }
        if (moved) {
          replaceRange(ta, pos, pos + moved.length, "", pos, pos);
          v = ta.value;
        }
        if (open.length) {
          var close = open.slice().reverse().map(wyCloser).join("");
          replaceRange(ta, pos, pos, close, pos + close.length, pos + close.length);
          reopen = open.join("");
        } else {
          ta.setSelectionRange(pos, pos);
        }
        reopen += moved;
      }
      var fake = {
        target: ta, key: "Enter", shiftKey: false, ctrlKey: false, altKey: false, metaKey: false,
        isComposing: false, prevented: false,
        preventDefault: function () { this.prevented = true; }
      };
      if (!shift) continueList(fake);
      if (!fake.prevented) {
        var s = ta.selectionStart;
        var nl = "\n" + lineAlign;
        replaceRange(ta, s, ta.selectionEnd, nl, s + nl.length, s + nl.length);
      }
      if (reopen) {
        var at = ta.selectionStart;
        replaceRange(ta, at, at, reopen, at + reopen.length, at + reopen.length);
      }
    };
  }

  function wyInTable() {
    var sel = window.getSelection();
    var node = sel.rangeCount && sel.getRangeAt(0).startContainer;
    var el = node && (node.nodeType === 1 ? node : node.parentNode);
    return !!(el && el.closest("table"));
  }

  function wyListen(root) {
    function mine() {
      return !!wy && wy.root === root;
    }
    root.addEventListener("input", function () {
      if (mine()) wyTyped();
    });
    root.addEventListener("keydown", function (e) {
      if (!mine() || e.isComposing) return;
      var mod = (e.ctrlKey || e.metaKey) && !e.altKey;
      if (e.key === "Escape") {
        e.preventDefault();
        root.blur();
      } else if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        if (!wyInTable()) wyOp(wyEnter(e.shiftKey));
      } else if ((e.key === "Backspace" || e.key === "Delete") && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        // Where lines meet, the browser would merge blocks its own way
        // (and lose the text into an empty-line block): do it in the
        // markdown. Backspace right after a list marker or "# " takes the
        // marker off; elsewhere it's left to the browser.
        if (wyInTable()) return;
        var st = wySel();
        if (st.start !== st.end) return;
        var md = st.md, pos = st.start;
        var lineStart = md.lastIndexOf("\n", pos - 1) + 1;
        var from = -1, to = -1;
        if (e.key === "Backspace") {
          if (pos > lineStart && /^\s*(?:#{1,3}\s+|>\s?|(?:[-*]\s+)?\[[ xX]?\]\s*|[-*]\s+|\d+\.\s+)$/.test(md.slice(lineStart, pos))) {
            from = lineStart;
            to = pos;
          } else if (pos > 0 && md.charAt(pos - 1) === "\n") {
            from = pos - 1;
            to = pos;
          }
        } else if (md.charAt(pos) === "\n") {
          from = pos;
          to = pos + 1;
        }
        if (from < 0) return;
        e.preventDefault();
        // The line on the other side of the break: a hidden line or a table
        // stays; a preset, picture or divider line goes as a whole.
        if (from !== lineStart || to !== pos) {
          var back = e.key === "Backspace";
          var oStart = back ? md.lastIndexOf("\n", from - 1) + 1 : to;
          var oEnd = back ? from : (md.indexOf("\n", to) === -1 ? md.length : md.indexOf("\n", to));
          var other = md.slice(oStart, oEnd);
          if (WY_HIDDEN_RE.test(other) || /^\s*\|/.test(other)) return;
          if (other.trim() && unstyledLine(other)) {
            from = back ? oStart : from;
            to = back ? to : oEnd;
          }
        }
        wyOp(function (ta) {
          replaceRange(ta, from, to, "", from, from);
        });
      } else if (mod && !e.shiftKey && e.code === "KeyZ") {
        e.preventDefault();
        wyUndo(false);
      } else if (mod && (e.code === "KeyY" || (e.shiftKey && e.code === "KeyZ"))) {
        e.preventDefault();
        wyUndo(true);
      } else if (mod && !e.shiftKey && (e.code === "KeyB" || e.code === "KeyI")) {
        e.preventDefault();
        var mark = e.code === "KeyB" ? "**" : "*";
        wyOp(function () { wrapSelection(mark, mark); });
      } else if (mod && e.code === "KeyU") {
        e.preventDefault();
      }
    });
    // What the browser would otherwise do its own way: new paragraphs,
    // its formatting, its undo, dropping HTML.
    root.addEventListener("beforeinput", function (e) {
      if (!mine()) return;
      var t = e.inputType;
      if (t === "insertParagraph" || t === "insertLineBreak") {
        e.preventDefault();
        if (!wyInTable()) wyOp(wyEnter(t === "insertLineBreak"));
      } else if (/^format/.test(t) || t === "insertFromDrop" || t === "deleteByDrag") {
        e.preventDefault();
      } else if (t === "historyUndo" || t === "historyRedo") {
        e.preventDefault();
        wyUndo(t === "historyRedo");
      }
    });
    // Paste: plain text, read as markdown; a picture goes in as an image.
    root.addEventListener("paste", function (e) {
      if (!mine()) return;
      e.preventDefault();
      var data = e.clipboardData;
      var files = imageFiles(data && data.files);
      if (files.length) {
        var ta = cellEl(wy.side, wy.name);
        wySyncText(true);
        insertImages(ta, ta.selectionStart, files);
        return;
      }
      var text = ((data && data.getData("text/plain")) || "").replace(/\r\n?/g, "\n");
      if (!text) return;
      wyOp(function (ta) {
        var s = ta.selectionStart;
        replaceRange(ta, s, ta.selectionEnd, text, s + text.length, s + text.length);
      });
    });
    // A checklist box ticks and unticks with a click.
    root.addEventListener("mousedown", function (e) {
      if (!mine()) return;
      var box = e.target.closest && e.target.closest(".md-box");
      if (!box) return;
      e.preventDefault();
      wyEndTyping();
      wy.undo.push(wySel());
      wy.redo = [];
      box.classList.toggle("done");
      var s = wySel();
      cellEl(wy.side, wy.name).value = s.md;
      wy.before = s;
    });
    root.addEventListener("blur", function () {
      // Switching to another window (Alt+Tab) keeps the page open: the
      // cursor is back in place on return.
      if (!document.hasFocus()) return;
      if (mine()) exitEditMode(wy.side, wy.name);
    });
  }

  // --- Selected page: the last page clicked. Presets and the formatting
  // buttons (when no page is open) work on it; it gets a highlight ring
  // and its number shows in the Preset panel's heading.

  var selected = { side: "front", name: "B1" };

  function selectedSlot() {
    return selected;
  }

  function pageLabel(slot) {
    return t("page {n}", shownPage(slot));
  }

  function selectPage(side, name) {
    selected = { side: side, name: name };
    document.querySelectorAll(".cell.selected").forEach(function (el) {
      el.classList.remove("selected");
    });
    cellEl(side, name).closest(".cell").classList.add("selected");
    document.getElementById("preset-target").textContent = "· " + pageLabel(selected);
  }

  // Replaces the selected page's text with the chosen preset.
  // There is no Apply button: picking a preset (or changing its options)
  // puts it on the selected page right away. A page holding nothing but a
  // preset line is replaced without asking, so trying presets or tweaking
  // tracker options doesn't nag; for a page with text of its own, the View
  // panel's "Ask before replacing text" decides.
  function applyPresetToCell() {
    var key = document.getElementById("preset-select").value;
    // "No preset" clears the page.
    var clear = key === "";
    if (!clear && !PRESETS[key]) return;
    if (key === "poster") return applyPoster();
    if (key === "tracker") return applyTracker();
    var slot = selectedSlot();
    var el = cellEl(slot.side, slot.name);
    if (clear && !ownText(el.value)) return;
    var onlyPreset = !!presetPage(el.value);
    var question = clear ? "Clear page {n}?" : "Replace the current text on page {n} with this preset?";
    if (ownText(el.value) && !onlyPreset && document.getElementById("ask-replace").checked &&
        !confirm(t(question, shownPage(slot)))) {
      syncPresetSelect();
      return;
    }
    el.value = clear ? withTurn("", hasTurnLine(el.value)) : withPageTitle(PRESETS[key]());
    renderCell(slot.side, slot.name);
    syncApplyButton();
  }

  // --- Challenge pages: a challenge longer than 100 goes on as many pages
  // as it needs, starting at its first page and going on in reading order.

  function pageText(n) {
    var slot = PAGE_TO_SLOT[String(n)];
    return slot ? cellEl(slot.side, slot.name).value : "";
  }

  // The challenge's part on that page (1 = its first page), or 0.
  function trackerPartOf(text) {
    var pp = presetPage(text);
    return pp && pp.key === "tracker" ? parseTrackerArgs(pp.m[2]).part : 0;
  }

  // The page where the selected page's challenge starts.
  function trackerFirstPage() {
    var n = PAGE_NUMBERS[selected.side][selected.name];
    var part = trackerPartOf(pageText(n));
    return part > 1 ? Math.max(1, n - part + 1) : n;
  }

  // The pages the panel's challenge would take, and those of them (after
  // the first) that hold something other than this challenge's pages.
  function trackerPlan() {
    var first = trackerFirstPage();
    var need = trackerPages(trackerLength());
    var last = Math.min(16, first + need - 1);
    var taken = [];
    for (var n = first + 1; n <= last; n++) {
      var text = pageText(n);
      if (ownText(text) && trackerPartOf(text) < 2) taken.push(n);
    }
    return { first: first, last: last, need: need, fits: first + need - 1 <= 16, taken: taken };
  }

  function pageList(nums) {
    return nums.join(", ");
  }

  // The panel's line under the options: which pages, and what gets replaced.
  function syncTrackerPages() {
    var el = document.getElementById("tracker-pages");
    if (document.getElementById("preset-select").value !== "tracker") return;
    var plan = trackerPlan();
    var text = plan.last > plan.first ? t("Pages {n}", plan.first + "–" + plan.last) : t("Page {n}", plan.first);
    if (!plan.fits) text += ". " + t("Doesn't fit: {n} pages are missing, the rest is cut off.", plan.first + plan.need - 1 - 16);
    if (plan.taken.length) text += ". " + t("It will replace pages {n}.", pageList(plan.taken));
    el.textContent = text;
    el.classList.toggle("warn", !plan.fits || plan.taken.length > 0);
  }

  // Writes the challenge on its first page and the pages after it, asking
  // first if that replaces other content; pages of an earlier, longer run
  // of the same challenge that are no longer needed are cleared.
  function applyTracker() {
    var plan = trackerPlan();
    var firstSlot = PAGE_TO_SLOT[String(plan.first)];
    var firstText = cellEl(firstSlot.side, firstSlot.name).value;
    var own = ownText(firstText) && !presetPage(firstText) && document.getElementById("ask-replace").checked;
    if (own && !confirm(t("Replace the current text on page {n} with this preset?", plan.first))) {
      syncPresetSelect();
      return;
    }
    if (plan.taken.length && !confirm(t("The challenge takes pages {n}.", plan.first + "–" + plan.last) + " " +
        t("Pages {n} will be replaced. Continue?", pageList(plan.taken)))) {
      syncPresetSelect();
      return;
    }
    selectPage(firstSlot.side, firstSlot.name);
    var line = trackerDirective();
    for (var n = plan.first; n <= plan.last; n++) {
      var slot = PAGE_TO_SLOT[String(n)];
      var ta = cellEl(slot.side, slot.name);
      var k = n - plan.first + 1;
      var own2 = k === 1 ? withPageTitle(line) : withTurn(line.replace(/\}\}$/, " part " + k + "}}"), hasTurnLine(ta.value));
      ta.value = own2;
      renderCell(slot.side, slot.name);
    }
    for (n = plan.last + 1; n <= 16 && trackerPartOf(pageText(n)) > 1; n++) {
      var old = PAGE_TO_SLOT[String(n)];
      var ot = cellEl(old.side, old.name);
      ot.value = withTurn("", hasTurnLine(ot.value));
      renderCell(old.side, old.name);
    }
    var showBack = document.getElementById("show-back");
    if (plan.last > 8 && !showBack.checked) {
      showBack.checked = true;
      showBack.dispatchEvent(new Event("change"));
    }
    syncPresetSelect();
  }

  // The poster's state in the panel: the picture it shows and the seed of
  // its mandala or maze (kept while the page has that kind; "New pattern"
  // drops it).
  var posterPicture = "";
  var posterSeed = null;

  // Puts the same {{poster ...}} line on pages 11, 12, 15 and 16, turning on
  // the back side if it was hidden. A picture poster with no picture yet
  // asks for one first.
  function applyPoster() {
    var line = PRESETS.poster();
    if (!line) {
      document.getElementById("poster-file").click();
      return;
    }
    var slots = POSTER_PAGES.map(function (n) { return PAGE_TO_SLOT[n]; });
    var own = slots.filter(function (sl) {
      var v = cellEl(sl.side, sl.name).value;
      return ownText(v) && !presetPage(v);
    }).map(function (sl) { return shownPage(sl); });
    if (own.length && document.getElementById("ask-replace").checked &&
        !confirm(t("Replace the text on pages {n} with the poster?", own.join(", ")))) {
      syncPresetSelect();
      return;
    }
    slots.forEach(function (sl) {
      var ta = cellEl(sl.side, sl.name);
      ta.value = withTurn(line, hasTurnLine(ta.value));
      renderCell(sl.side, sl.name);
    });
    var showBack = document.getElementById("show-back");
    if (!showBack.checked) {
      showBack.checked = true;
      showBack.dispatchEvent(new Event("change"));
    }
    if (POSTER_PAGES.indexOf(String(PAGE_NUMBERS[selected.side][selected.name])) === -1) {
      var p12 = PAGE_TO_SLOT["12"];
      selectPage(p12.side, p12.name);
    }
    syncPresetSelect();
  }

  // "Apply to page N" shows when a preset is chosen but the selected page
  // doesn't have it yet (picking the same menu entry again isn't a change).
  function syncApplyButton() {
    var key = document.getElementById("preset-select").value;
    var slot = selectedSlot();
    var btn = document.getElementById("btn-apply-preset");
    btn.hidden = !key || presetKeyOf(cellEl(slot.side, slot.name).value) === key;
    btn.textContent = t("Apply to page {n}", shownPage(slot));
    var isPreset = !!presetPage(cellEl(slot.side, slot.name).value);
    document.getElementById("btn-edit-text").hidden = !isPreset;
    // Formatting only means something on a page of your own text.
    document.getElementById("format-card").hidden = isPreset;
    var sizeField = document.getElementById("text-size");
    if (document.activeElement !== sizeField) sizeField.value = textSizePt(textSizeOf(cellEl(slot.side, slot.name).value));
  }

  // Which preset (if any) the page's text is: the preset menu shows it, so
  // picking any other entry is a change, and so applies.
  var DIRECTIVE_PRESET = {
    hours: "tracker", days: "tracker",
    grid: "paper", dots: "paper", lines: "paper", iso: "paper", isodots: "paper", hex: "paper",
    qr: "code", barcode: "code",
    gratitude: "journal",
  };

  function presetKeyOf(text) {
    var pp = presetPage(text);
    return pp ? pp.key : "";
  }

  // A preset page: a preset line alone, or with one line of text above it
  // (a title, added through "Edit as text"). Such a page is set up in the
  // panel; clicking it only selects it. Anything else is the user's own
  // text and opens in the editor.
  function presetPage(text) {
    var lines = (text || "").split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) {
      return l && !SIZE_LINE_RE.test(l) && !TURN_LINE_RE.test(l) && !NONUMBER_LINE_RE.test(l) && !NOLINES_LINE_RE.test(l);
    });
    if (!lines.length) return null;
    // A QR / barcode card may hold several codes, a line each, under an
    // optional title line.
    var codeTitle = DIRECTIVE_RE.test(lines[0]) ? "" : lines[0];
    var codeLines = codeTitle ? lines.slice(1) : lines;
    if (codeLines.length > 1 && codeLines.length <= CODE_MAX) {
      var codes = codeLines.map(function (l) { return DIRECTIVE_RE.exec(l); });
      var allCodes = codes.every(function (cm) { return cm && /^(qr|barcode)$/i.test(cm[1]); });
      return allCodes ? { key: "code", m: codes[0], codes: codes, titleLine: codeTitle } : null;
    }
    if (lines.length > 2) return null;
    var m = DIRECTIVE_RE.exec(lines[lines.length - 1]);
    if (!m) return null;
    var name = m[1].toLowerCase();
    var key = DIRECTIVE_PRESET[name] || (PRESETS[name] ? name : "");
    if (!key) return null;
    var titleLine = lines.length === 2 ? lines[0] : "";
    if (DIRECTIVE_RE.test(titleLine)) return null;
    return { key: key, m: m, titleLine: titleLine };
  }

  // A new preset line for the selected page, keeping the title line above
  // its old preset, if it had one.
  function withPageTitle(line) {
    var slot = selectedSlot();
    var text = cellEl(slot.side, slot.name).value;
    var pp = presetPage(text);
    return withTurn(pp && pp.titleLine ? pp.titleLine + "\n" + line : line, hasTurnLine(text));
  }

  function syncPresetSelect() {
    var slot = selectedSlot();
    var text = cellEl(slot.side, slot.name).value;
    var pp = presetPage(text);
    var key = pp ? pp.key : "";
    // The menu shows the page's own preset, or "Blank page".
    document.getElementById("preset-select").value = key;
    if (key === "poster") {
      var po = parsePosterArgs(pp.m[2]);
      document.getElementById("poster-kind").value = po.kind;
      if (po.kind === "picture") {
        posterPicture = po.img;
        document.getElementById("poster-fit").checked = po.fit;
      } else {
        posterSeed = { kind: po.kind, seed: po.seed };
      }
    }
    // Show the page's own sudoku settings.
    if (key === "sudoku") {
      var opts = parseSudokuArgs(pp.m[2]);
      document.getElementById("sudoku-level").value = opts.level;
      document.getElementById("sudoku-count").value = String(opts.count);
    }
    if (key === "calendar") {
      var cal = parseCalendarArgs(pp.m[2]);
      document.getElementById("cal-view").value = cal.view;
      document.getElementById("cal-start").value = cal.start ? (cal.start === 7 ? "sun" : "mon") : localeWeekStart();
      setCalendarInputs(cal.year, cal.month, cal.day);
    }
    if (key === "yatzy") {
      document.getElementById("yatzy-players").value = String(parseYatzyPlayers(pp.m[2]));
    }
    var dm = pp && pp.m;
    if (key === "decision") document.getElementById("decision-topic").value = dm[2] || "";
    if (key === "wheel") document.getElementById("wheel-areas").value = dm[2] || "";
    if (key === "cornell") document.getElementById("cornell-topic").value = dm[2] || "";
    if (key === "staff") document.getElementById("staff-count").value = String(countArg(dm[2], STAFF_COUNTS, 8));
    if (key === "storyboard") document.getElementById("storyboard-count").value = String(countArg(dm[2], STORYBOARD_COUNTS, 3));
    if (key === "expenses") {
      var eo = parseExpensesArgs(dm[2]);
      document.getElementById("expenses-names").value = eo.names.join(", ");
    }
    if (key === "paper") {
      document.getElementById("paper-kind").value = dm[1].toLowerCase();
      document.getElementById("paper-step").value = paperStep(dm[1].toLowerCase(), dm[2]);
    }
    if (key === "opening") {
      var oo = parseOpeningArgs(dm[2]);
      document.getElementById("opening-num").value = String(oo.n);
      document.getElementById("opening-part").value = oo.part;
      document.getElementById("opening-notation").value = oo.notation;
    }
    if (key === "chess") {
      var co2 = parseCodeArgs(dm[2]);
      var ck = co2.data.toLowerCase();
      document.getElementById("chess-kind").value = !ck || ck === "start" ? "start" : ck === "empty" ? "empty" : "fen";
      document.getElementById("chess-fen").value = ck && ck !== "start" && ck !== "empty" ? co2.data : "";
      document.getElementById("chess-caption").value = co2.caption;
    }
    if (key === "crossword" || key === "filword") {
      var po = parsePuzzleArgs(dm[2]);
      document.getElementById(key + "-num").value = String(po.n);
      document.getElementById(key + "-part").value = key === "filword" && po.part === "clues" ? "grid" : po.part;
    }
    if (key === "ice") {
      var ice = parseIceArgs(dm[2]);
      ["name", "contact", "phone", "blood"].forEach(function (k) {
        document.getElementById("ice-" + k).value = ice[k];
      });
      var rel = ice.relation.toLowerCase();
      var known = ["friend", "relative", "colleague", "partner"].indexOf(rel) !== -1;
      document.getElementById("ice-relation").value = !rel ? "" : known ? rel : "other";
      document.getElementById("ice-relation-other").value = known ? "" : ice.relation;
      ["allergy", "conditions"].forEach(function (k) {
        var v = ice[k], lv = v.toLowerCase();
        document.getElementById("ice-" + k).value = !v ? "" : lv === "no" ? "no" : "yes";
        document.getElementById("ice-" + k + "-text").value = !v || lv === "no" || lv === "yes" ? "" : v;
      });
      document.getElementById("ice-organs").value = /^(yes|no)$/i.test(ice.organs) ? ice.organs.toLowerCase() : "";
      // No date on the card yet: today's.
      document.getElementById("ice-date").value = /^\d{4}-\d{2}-\d{2}$/.test(ice.date) ? ice.date : todayIso();
    }
    if (key === "code") {
      setCodeRows((pp.codes || [dm]).map(function (cm) {
        var co = parseCodeArgs(cm[2]);
        return { kind: cm[1].toLowerCase(), data: co.data, caption: co.caption };
      }));
    }
    if (key === "tracker") {
      var tr = parseTrackerArgs(dm[2]);
      var tu = dm[1].toLowerCase();
      document.getElementById("tracker-unit").value = tu;
      document.getElementById("tracker-shape").value = tr.shape;
      document.getElementById("tracker-marks").checked = tr.marks;
      document.getElementById("tracker-hints").checked = tr.hints;
      document.getElementById("tracker-done").value = String(tr.done);
      document.getElementById("tracker-length").value = String(tr.length);
      if (tr.start) {
        var ts = tr.start;
        var tday = ts.getFullYear() + "-" + pad2(ts.getMonth() + 1) + "-" + pad2(ts.getDate());
        var tin = document.getElementById(tu === "hours" ? "tracker-start-time" : "tracker-start-date");
        tin.value = tu === "hours" ? tday + "T" + pad2(ts.getHours()) + ":" + pad2(ts.getMinutes()) : tday;
        tin.dataset.touched = "1";
      }
    }
    if (key === "expenses") document.getElementById("expenses-people").value = String(parseExpensesArgs(dm[2]).count);
    syncPresetOptions();
  }

  // --- Formatting buttons: wrap the selection in the page being edited
  // (or, if none is, the last page clicked), e.g. "**" ... "**" or
  // "{red}" ... "{/red}". Pressing the button again on text that already
  // has the style takes it off. Marks work within a line, so a selection
  // over several lines (or a whole line with its list marker) is styled
  // line by line, after each line's "1. " / "- " / "[ ] " marker. With
  // nothing selected, insert an empty pair with the cursor inside it.

  // What stays outside the marks at the start of a line: indent and a list
  // or checklist marker.
  var LINE_PREFIX_RE = /^(?:\{(?:center|right)\})?\s*(?:(?:[-*]\s+)?\[[ xX]?\](?:\s+|$)|[-*]\s+|\d+\.\s+)?/;

  // Is s already wrapped in open...close? "*" (italic) has to tell itself
  // apart from "**" (bold): "***x***" is both.
  function hasMarks(s, open, close) {
    if (s.length < open.length + close.length + 1) return false;
    if (open === "*" || open === "**") {
      var lead = /^\*+/.exec(s), trail = /\*+$/.exec(s);
      var ok = open === "*" ? function (n) { return n === 1 || n === 3; } : function (n) { return n === 2 || n === 3; };
      return !!lead && !!trail && ok(lead[0].length) && ok(trail[0].length) && lead[0].length < s.length;
    }
    return s.slice(0, open.length) === open && s.slice(-close.length) === close;
  }

  // Is the text between a and b sitting inside open...close? For stars,
  // the whole run of stars on each side counts ("**x**" isn't italic).
  function marksAround(value, a, b, open, close) {
    if (open === "*" || open === "**") {
      var left = /\**$/.exec(value.slice(0, a))[0].length;
      var right = /^\**/.exec(value.slice(b))[0].length;
      var n = open.length;
      return (left === n || left === 3) && (right === n || right === 3);
    }
    return value.slice(a - open.length, a) === open && value.slice(b, b + close.length) === close;
  }

  function stripMarks(s, open, close) {
    return s.slice(open.length, s.length - close.length);
  }

  // Lines marks don't go into: tables, presets, pictures, dividers.
  function unstyledLine(line) {
    var t = line.trim();
    return /^\|/.test(t) || DIRECTIVE_RE.test(t) || IMAGE_LINE_RE.test(t) || /^-{3,}$/.test(t) || /^\*{3,}$/.test(t);
  }

  function wrapSelection(open, close) {
    var ta = editTarget();
    var value = ta.value;
    var start = ta.selectionStart;
    var end = ta.selectionEnd;
    var lineStart = value.lastIndexOf("\n", start - 1) + 1;
    var lineEndNl = value.indexOf("\n", start);
    var lineEnd = lineEndNl === -1 ? value.length : lineEndNl;
    var prefixLen = LINE_PREFIX_RE.exec(value.slice(lineStart, lineEnd))[0].length;
    var multiLine = value.slice(start, end).replace(/\n$/, "").indexOf("\n") !== -1;

    if (start === end) {
      // Pressed twice with nothing typed in between: take the pair away.
      if (value.slice(start - open.length, start) === open && value.slice(start, start + close.length) === close) {
        replaceRange(ta, start - open.length, start + close.length, "", start - open.length, start - open.length);
      } else {
        var inner = start + open.length;
        replaceRange(ta, start, end, open + close, inner, inner);
      }
      return;
    }

    if (!multiLine && start >= lineStart + prefixLen) {
      // Part of one line. Spaces at the edges of the selection (a
      // double-clicked word takes its space along) stay outside the marks.
      var sel = value.slice(start, end);
      var lead = sel.length - sel.replace(/^\s+/, "").length;
      var core = sel.trim();
      if (!core) return;
      var a = start + lead, b = a + core.length;
      if (hasMarks(core, open, close)) {
        var bare = stripMarks(core, open, close);
        replaceRange(ta, a, b, bare, a, a + bare.length);
      } else if (marksAround(value, a, b, open, close)) {
        // The selection is the text between the marks.
        replaceRange(ta, a - open.length, b + close.length, core, a - open.length, b - open.length);
      } else {
        replaceRange(ta, a, b, open + core + close, a + open.length, b + open.length);
      }
      return;
    }

    // Whole lines, each styled on its own after its list marker.
    var selEnd = end;
    if (value.charAt(selEnd - 1) === "\n") selEnd--;
    var endNl = value.indexOf("\n", selEnd);
    var to = endNl === -1 ? value.length : endNl;
    var lines = value.slice(lineStart, to).split("\n");
    var parts = lines.map(function (l) {
      var pre = LINE_PREFIX_RE.exec(l)[0];
      var body = l.slice(pre.length).replace(/\s+$/, "");
      return { pre: pre, body: body, tail: l.slice(pre.length + body.length), skip: !body || unstyledLine(l) };
    });
    var styled = parts.filter(function (p) { return !p.skip; });
    if (!styled.length) return;
    var off = styled.every(function (p) { return hasMarks(p.body, open, close); });
    var out = parts.map(function (p) {
      if (p.skip) return p.pre + p.body + p.tail;
      var body = off ? stripMarks(p.body, open, close) : hasMarks(p.body, open, close) ? p.body : open + p.body + close;
      return p.pre + body + p.tail;
    }).join("\n");
    replaceRange(ta, lineStart, to, out, lineStart, lineStart + out.length);
  }

  function editTarget() {
    if (!currentEditingSlot) {
      var slot = selectedSlot();
      focusCellForEditing(slot.side, slot.name);
    }
    return cellEl(currentEditingSlot.side, currentEditingSlot.name);
  }

  // Replaces ta's [start, end) with text, keeping undo history where the
  // browser allows it, then selects [selStart, selEnd).
  function replaceRange(ta, start, end, text, selStart, selEnd) {
    if (wy) {
      ta.setRangeText(text, start, end, "end");
      ta.setSelectionRange(selStart, selEnd);
      return;
    }
    ta.focus();
    ta.setSelectionRange(start, end);
    if (!document.execCommand || !document.execCommand("insertText", false, text)) {
      ta.setRangeText(text, start, end, "end");
    }
    ta.setSelectionRange(selStart, selEnd);
  }

  var LIST_PREFIX_RE = { ul: /^[-*]\s+(?!\[[ xX]?\](\s|$))/, ol: /^\d+\.\s+/, check: /^(?:[-*]\s+)?\[[ xX]?\](\s+|$)/ };
  var LIST_MARKER = { ul: "- ", check: "[ ] " };

  // Turns every line touched by the selection into a list item, or, if they
  // already all are items of that kind, back into plain lines. Switching
  // between bullets and numbers replaces the old marker.
  function toggleList(kind) {
    var ta = editTarget();
    var value = ta.value;
    // Whole lines from the selection's first to its last; a selection that
    // ends right after a line break doesn't take in the next line.
    var start = value.lastIndexOf("\n", ta.selectionStart - 1) + 1;
    var selEnd = ta.selectionEnd;
    if (selEnd > ta.selectionStart && value.charAt(selEnd - 1) === "\n") selEnd--;
    var endNl = value.indexOf("\n", selEnd);
    var end = endNl === -1 ? value.length : endNl;
    var lines = value.slice(start, end).split("\n");
    var isItem = function (l) {
      return LIST_PREFIX_RE[kind].test(l.replace(ALIGN_RE, ""));
    };
    var allItems = lines.every(function (l) {
      return l.trim() === "" || isItem(l);
    }) && lines.some(isItem);
    var n = 0;
    var out = lines.map(function (l) {
      var al = (ALIGN_RE.exec(l) || [""])[0];
      l = l.slice(al.length);
      var bare = l.replace(LIST_PREFIX_RE.check, "").replace(LIST_PREFIX_RE.ul, "").replace(LIST_PREFIX_RE.ol, "");
      if (allItems) return al + bare;
      if (l.trim() === "" && lines.length > 1) return al + l;
      n++;
      return al + (LIST_MARKER[kind] || n + ". ") + bare;
    }).join("\n");
    // With nothing selected the cursor goes to the end of the line, ready
    // for typing (a selected "- " would be typed over). A selection stays
    // selected, so pressing again turns the list back.
    if (ta.selectionStart === ta.selectionEnd) {
      replaceRange(ta, start, end, out, start + out.length, start + out.length);
    } else {
      replaceRange(ta, start, end, out, start, start + out.length);
    }
  }

  // Enter at the end of a list line starts the next item: "- " again, the
  // next number, or an empty box "[ ] ". Enter on an item with nothing
  // after its marker ends the list instead (the marker is removed).
  function continueList(e) {
    var ta = e.target;
    if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    if (ta.selectionStart !== ta.selectionEnd) return;
    var pos = ta.selectionStart;
    var value = ta.value;
    var lineStart = value.lastIndexOf("\n", pos - 1) + 1;
    var lineEnd = value.indexOf("\n", pos);
    if (lineEnd === -1) lineEnd = value.length;
    // Only at the end of the line (trailing spaces don't count).
    if (value.slice(pos, lineEnd).trim()) return;
    var line = value.slice(lineStart, pos);
    var al = (ALIGN_RE.exec(line) || [""])[0];
    var m = /^(\s*)(?:(\d+)\.\s+|([-*])\s+)?(\[[ xX]?\](?:\s+|$))?(.*)$/.exec(line.slice(al.length));
    if (!m || !(m[2] || m[3] || m[4])) return;
    e.preventDefault();
    if (!m[5].trim()) {
      replaceRange(ta, lineStart, lineEnd, "", lineStart, lineStart);
      return;
    }
    var marker = al + m[1] + (m[2] ? parseInt(m[2], 10) + 1 + ". " : m[3] ? m[3] + " " : "") + (m[4] ? "[ ] " : "");
    var caret = pos + 1 + marker.length;
    replaceRange(ta, pos, lineEnd, "\n" + marker, caret, caret);
  }

  // Inserts `block` (one or more lines) on lines of its own at `pos`, and
  // puts the cursor right after it. A page textarea that isn't being edited
  // any more (e.g. after a file dialog) is updated and re-rendered.
  function insertLines(ta, pos, block) {
    var value = ta.value;
    var before = pos > 0 && value.charAt(pos - 1) !== "\n" ? "\n" : "";
    var after = pos < value.length && value.charAt(pos) !== "\n" ? "\n" : "";
    if (pos === value.length) after = "\n";
    var text = before + block + after;
    var caret = pos + text.length;
    if (document.activeElement === ta) {
      replaceRange(ta, pos, pos, text, caret, caret);
    } else {
      ta.value = value.slice(0, pos) + text + value.slice(pos);
      ta.setSelectionRange(caret, caret);
    }
    var inner = ta.closest(".cell-inner");
    if (inner && (!inner.classList.contains("editing") || inner.classList.contains("wysiwyg"))) {
      var slot = slotOfCell(ta);
      renderCell(slot.side, slot.name);
    }
  }

  function slotOfCell(ta) {
    var parts = ta.id.split("-"); // "cell-front-A1"
    return { side: parts[1], name: parts[2] };
  }

  function insertDivider() {
    var ta = editTarget();
    insertLines(ta, ta.selectionEnd, "---");
  }

  // Left, center or right for every line the selection touches (tables,
  // preset lines and blank lines stay as they are).
  function setAlign(align) {
    var ta = editTarget();
    var value = ta.value;
    var selStart = ta.selectionStart, selEnd = ta.selectionEnd;
    var start = value.lastIndexOf("\n", selStart - 1) + 1;
    var last = selEnd;
    if (last > selStart && value.charAt(last - 1) === "\n") last--;
    var endNl = value.indexOf("\n", last);
    var end = endNl === -1 ? value.length : endNl;
    var tag = align === "left" ? "" : "{" + align + "}";
    var at = start;
    // A position in the old text -> the same place in the new one.
    var moves = [];
    var out = value.slice(start, end).split("\n").map(function (l) {
      var old = (ALIGN_RE.exec(l) || [""])[0];
      var rest = l.slice(old.length);
      var nl = rest.trim() === "" || WY_HIDDEN_RE.test(rest) || unstyledLine(rest) ? l : tag + rest;
      moves.push({ at: at, old: old.length, now: nl.length - rest.length });
      at += l.length + 1;
      return nl;
    }).join("\n");
    if (out === value.slice(start, end)) return;
    function map(pos) {
      var shift = 0;
      moves.forEach(function (m) {
        if (pos < m.at) return;
        if (pos < m.at + m.old) shift += m.at - pos + m.now;
        else shift += m.now - m.old;
      });
      return pos + shift;
    }
    replaceRange(ta, start, end, out, map(selStart), map(selEnd));
  }

  function insertRule() {
    var ta = editTarget();
    insertLines(ta, ta.selectionEnd, "***");
  }

  function insertTable() {
    var ta = editTarget();
    var pos = ta.selectionEnd;
    insertLines(ta, pos, ["| A | B | C |", "|---|---|---|", "|   |   |   |", "|   |   |   |"].join("\n"));
    // On the page itself, the first heading is selected, ready to type over.
    if (wy) {
      var i = ta.value.indexOf("| A | B | C |", pos);
      if (i !== -1) ta.setSelectionRange(i + 2, i + 3);
    }
  }

  // Pictures are scaled down to at most this many pixels on the long side:
  // a page is ~74 x 105 mm, so this is still ~300 dpi at full page size,
  // and keeps the exported .md reasonably small.
  var IMAGE_MAX_PX = 1400;

  function readImageFile(file, callback) {
    var reader = new FileReader();
    reader.onload = function () {
      var dataUrl = reader.result;
      if (file.type === "image/svg+xml" || file.type === "image/gif") return callback(dataUrl);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, IMAGE_MAX_PX / Math.max(img.naturalWidth, img.naturalHeight));
        if (scale === 1 && file.size < 400 * 1024) return callback(dataUrl);
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.naturalWidth * scale);
        canvas.height = Math.round(img.naturalHeight * scale);
        var ctx = canvas.getContext("2d");
        // PNG keeps transparency (drawings, logos); photos go to JPEG.
        var png = file.type === "image/png";
        if (!png) {
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(png ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.88));
      };
      img.onerror = function () {
        alert(t("Couldn't read this image: ") + file.name);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  function imageFiles(list) {
    return Array.prototype.filter.call(list || [], function (f) {
      return /^image\//.test(f.type);
    });
  }

  // Image button: remember where to insert before the file dialog takes
  // focus away (the page being edited closes when it loses focus).
  var imageTarget = null;

  function pickImage() {
    var ta = editTarget();
    imageTarget = { ta: ta, pos: ta.selectionEnd };
    document.getElementById("image-file").click();
  }

  // Adds the pictures to the booklet and inserts one "![][img-N]" line per
  // picture into `ta` at `pos`, in order.
  function insertImages(ta, pos, files) {
    var refs = [];
    var pending = files.length;
    files.forEach(function (file, i) {
      readImageFile(file, function (dataUrl) {
        refs[i] = "![][" + addImage(dataUrl) + "]";
        if (--pending === 0) insertLines(ta, pos, refs.filter(Boolean).join("\n"));
      });
    });
  }

  // --- Tabs, help language and view options ---

  function showTab(name) {
    document.querySelectorAll(".tab").forEach(function (tab) {
      var on = tab.dataset.tab === name;
      tab.classList.toggle("active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.getElementById("tab-editor").hidden = name !== "editor";
    document.getElementById("tab-help").hidden = name !== "help";
    document.getElementById("tab-changes").hidden = name !== "changes";
  }

  function readPref(key) {
    try {
      return localStorage.getItem("foldlet." + key);
    } catch (e) {
      return null;
    }
  }

  function writePref(key, value) {
    try {
      localStorage.setItem("foldlet." + key, value);
    } catch (e) {
      /* private mode etc.: just don't remember */
    }
  }

  // Interface text in the top bar, the panel and the side headings is
  // translated in place: each text node and title/aria-label keeps its
  // English original, so switching back and forth always starts from it.
  // Text that app.js sets itself (the page in the Preset heading, the
  // Apply button, the marks label) is redone by its own code.
  var DYNAMIC_TEXT = { "preset-target": 1, "btn-apply-preset": 1, "tracker-marks-text": 1, "btn-tracker-now": 1, "tracker-pages": 1 };

  function translateStatic() {
    document.querySelectorAll(".topbar, .panel, .sheet-label, .site-footer").forEach(function (root) {
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) {
        if (node.parentNode && DYNAMIC_TEXT[node.parentNode.id]) continue;
        if (node.enText === undefined) {
          if (!node.nodeValue.trim()) continue;
          node.enText = node.nodeValue;
        }
        var key = node.enText.trim();
        node.nodeValue = node.enText.replace(key, t(key));
      }
      root.querySelectorAll("[title], [aria-label], [placeholder], optgroup[label]").forEach(function (el) {
        ["title", "aria-label", "placeholder", "label"].forEach(function (attr) {
          if (!el.hasAttribute(attr)) return;
          var prop = { title: "enTitle", "aria-label": "enAria", placeholder: "enPlaceholder", label: "enLabel" }[attr];
          if (el[prop] === undefined) el[prop] = el.getAttribute(attr);
          el.setAttribute(attr, t(el[prop]));
        });
      });
    });
  }

  // The openings menu shows names in the site language, so it is rebuilt
  // after every language switch (keeping the choice).
  function fillOpeningMenu() {
    var sel = document.getElementById("opening-num");
    var keep = sel.value || "1";
    sel.innerHTML = "";
    chessData().openings.forEach(function (op, i) {
      var opt = document.createElement("option");
      opt.value = String(i + 1);
      opt.textContent = i + 1 + ". " + openingName(op);
      sel.appendChild(opt);
    });
    sel.value = keep;
  }

  function setLanguage(lang) {
    siteLang = LANGS.indexOf(lang) !== -1 ? lang : "en";
    document.documentElement.lang = siteLang;
    document.getElementById("site-lang").value = siteLang;
    writePref("lang", siteLang);
    translateStatic();
    fillOpeningMenu();
    document.querySelectorAll(".help-body").forEach(function (el) {
      el.hidden = el.dataset.lang !== siteLang;
    });
    // Redo the text app.js sets, and redraw the pages: presets print
    // month names and titles in the site language.
    selectPage(selected.side, selected.name);
    renderAllCells();
  }

  function initChrome() {
    document.querySelectorAll(".tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        showTab(tab.dataset.tab);
      });
    });
    // Links that open a tab, like "What's new" in the footer.
    document.querySelectorAll("[data-show-tab]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        showTab(link.dataset.showTab);
        window.scrollTo(0, 0);
      });
    });

    document.getElementById("site-lang").addEventListener("change", function (e) {
      setLanguage(e.target.value);
    });

    document.querySelectorAll("[data-keep-edit]").forEach(function (btn) {
      // Keep focus (and the selection) in the textarea being edited.
      btn.addEventListener("mousedown", function (e) {
        e.preventDefault();
      });
      btn.addEventListener("click", function () {
        function run() {
          if (btn.dataset.list) toggleList(btn.dataset.list);
          else if (btn.dataset.align) setAlign(btn.dataset.align);
          else if (btn.dataset.insert === "divider") insertDivider();
          else if (btn.dataset.insert === "rule") insertRule();
          else if (btn.dataset.insert === "table") insertTable();
          else if (btn.dataset.insert === "image") pickImage();
          else if (btn.dataset.color) wrapSelection("{" + btn.dataset.color + "}", "{/" + btn.dataset.color + "}");
          else wrapSelection(btn.dataset.wrap, btn.dataset.wrap);
        }
        if (!currentEditingSlot) focusCellForEditing(selected.side, selected.name);
        if (wy) wyOp(run);
        else run();
      });
    });

    var imageInput = document.getElementById("image-file");
    imageInput.addEventListener("change", function () {
      var files = imageFiles(imageInput.files);
      if (files.length && imageTarget) insertImages(imageTarget.ta, imageTarget.pos, files);
      imageInput.value = "";
    });

    // Paste (Ctrl+V) a picture into a page being edited.
    var textareas = SLOTS.map(function (s) {
      return cellEl(s.side, s.name);
    });
    textareas.forEach(function (ta) {
      ta.addEventListener("keydown", continueList);
      ta.addEventListener("keydown", function (e) {
        if (e.key === "Escape") ta.blur();
      });
      ta.addEventListener("input", function () {
        var slot = slotOfCell(ta);
        syncTextSize(slot.side, slot.name);
        syncTurn(slot.side, slot.name);
      });
      ta.addEventListener("paste", function (e) {
        var files = imageFiles(e.clipboardData && e.clipboardData.files);
        if (!files.length) return;
        e.preventDefault();
        insertImages(ta, ta.selectionStart, files);
      });
    });

    // Drop picture files onto a page: added at the cursor if the page is
    // being edited, otherwise at the end of its text.
    function hasFiles(e) {
      return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, "Files") !== -1;
    }
    document.querySelectorAll(".cell").forEach(function (el) {
      el.addEventListener("dragover", function (e) {
        if (!hasFiles(e)) return;
        e.preventDefault();
        el.classList.add("drop-target");
      });
      el.addEventListener("dragleave", function () {
        el.classList.remove("drop-target");
      });
      el.addEventListener("drop", function (e) {
        el.classList.remove("drop-target");
        var files = imageFiles(e.dataTransfer && e.dataTransfer.files);
        if (!files.length) return;
        e.preventDefault();
        var ta = el.querySelector("textarea");
        var dropSlot = slotOfCell(ta);
        if (wyIs(dropSlot.side, dropSlot.name)) wySyncText(true);
        var editing = ta.closest(".cell-inner").classList.contains("editing");
        var pos = editing ? ta.selectionStart : ta.value.length;
        insertImages(ta, pos, files);
      });
    });

    var sizeField = document.getElementById("text-size");
    function applySize(pt) {
      if (!(pt > 0)) {
        syncPresetSelect();
        return;
      }
      pt = Math.round(pt * 100) / 100;
      sizeField.value = pt;
      // The normal size takes the line away.
      setTextSize(pt === TEXT_SIZE_PT[""] ? "" : String(pt));
    }
    sizeField.addEventListener("change", function () {
      applySize(parseFloat(String(sizeField.value).replace(",", ".")));
    });
    sizeField.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        applySize(stepTextSize(parseFloat(sizeField.value) || TEXT_SIZE_PT[""], e.key === "ArrowUp" ? 1 : -1));
      } else if (e.key === "Enter") {
        sizeField.blur();
      }
    });
    sizeField.addEventListener("wheel", function (e) {
      if (document.activeElement === sizeField) e.preventDefault();
    }, { passive: false });
    document.querySelectorAll(".size-step").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applySize(stepTextSize(parseFloat(sizeField.value) || TEXT_SIZE_PT[""], +btn.dataset.step));
      });
    });

    // Del clears the selected page (a preset or your text) when no page is
    // open for typing and focus isn't in a field. Ctrl+Z / Ctrl+Y step back
    // and forward through the history (see History above); e.code, so they
    // work in any keyboard layout.
    document.addEventListener("keydown", function (e) {
      var tag = e.target.tagName;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || e.target.isContentEditable) return;
      if (currentEditingSlot || document.getElementById("tab-editor").hidden) return;
      var slot = selectedSlot();
      var el = cellEl(slot.side, slot.name);
      var mod = (e.ctrlKey || e.metaKey) && !e.altKey;
      if (e.key === "Delete" && !e.ctrlKey && !e.altKey && !e.metaKey) {
        if (!ownText(el.value)) return;
        e.preventDefault();
        document.getElementById("preset-select").value = "";
        applyPresetToCell();
        syncPresetSelect();
      } else if (mod && !e.shiftKey && e.code === "KeyZ") {
        e.preventDefault();
        historyBack();
      } else if (mod && (e.code === "KeyY" || (e.shiftKey && e.code === "KeyZ"))) {
        e.preventDefault();
        historyForward();
      }
    });
    document.getElementById("btn-undo").addEventListener("click", historyBack);
    document.getElementById("btn-redo").addEventListener("click", historyForward);
    syncHistoryButtons();

    // Drag a page onto another one to swap their contents. A mouse drag
    // starts after a few pixels of movement, so a plain click still selects
    // or opens the page; on a touch screen hold the page first, so a swipe
    // still scrolls. Pages 9-16 take part only while the back side is shown
    // (hidden cards can't be dropped on).
    function swapPages(a, b) {
      var ta = cellEl(a.side, a.name), tb = cellEl(b.side, b.name);
      // An upside-down page stays upside down: its {{turn}} line belongs to
      // the place in the booklet, not to the content.
      var turnA = hasTurnLine(ta.value), turnB = hasTurnLine(tb.value);
      var x = withTurn(tb.value, turnA);
      tb.value = withTurn(ta.value, turnB);
      ta.value = x;
      renderCell(a.side, a.name);
      renderCell(b.side, b.name);
      selectPage(b.side, b.name);
      syncPresetSelect();
    }

    function slotOfCard(card) {
      return card ? slotOfCell(card.querySelector("textarea")) : null;
    }

    var drag = null;
    var dragGhost = document.createElement("div");
    dragGhost.className = "page-drag-ghost no-print";
    dragGhost.hidden = true;
    document.body.appendChild(dragGhost);

    function cardAt(x, y) {
      var hit = document.elementFromPoint(x, y);
      var card = hit && hit.closest(".sheet .cell");
      return card && card.offsetParent !== null ? card : null;
    }

    function startDrag() {
      drag.active = true;
      clearTimeout(drag.timer);
      drag.card.classList.add("drag-source");
      document.body.classList.add("page-dragging");
      dragGhost.hidden = false;
      try { drag.card.setPointerCapture(drag.pointerId); } catch (err) { /* already released */ }
      requestAnimationFrame(autoScroll);
    }

    // Near the top or bottom edge of the window the page list scrolls, so
    // a page can be carried to one far away (pages 1 -> 16).
    function autoScroll() {
      if (!drag || !drag.active) return;
      var edge = 60, y = drag.lastY, dy = 0;
      if (y < edge) dy = -Math.ceil((edge - y) / 4);
      else if (y > window.innerHeight - edge) dy = Math.ceil((y - window.innerHeight + edge) / 4);
      if (dy) {
        window.scrollBy(0, dy);
        moveDrag(drag.lastX, drag.lastY);
      }
      requestAnimationFrame(autoScroll);
    }

    function moveDrag(x, y) {
      drag.lastX = x;
      drag.lastY = y;
      var target = cardAt(x, y);
      if (target === drag.card) target = null;
      if (target !== drag.target) {
        if (drag.target) drag.target.classList.remove("swap-target");
        if (target) target.classList.add("swap-target");
        drag.target = target;
      }
      var from = shownPage(drag.slot);
      var to = target ? slotOfCard(target) : null;
      dragGhost.textContent = to ? from + " \u21c4 " + shownPage(to) : pageLabel(drag.slot);
      dragGhost.style.left = x + 14 + "px";
      dragGhost.style.top = y + 14 + "px";
    }

    function endDrag(drop) {
      if (!drag) return;
      clearTimeout(drag.timer);
      var d = drag;
      drag = null;
      if (!d.active) return;
      d.card.classList.remove("drag-source");
      if (d.target) d.target.classList.remove("swap-target");
      document.body.classList.remove("page-dragging");
      dragGhost.hidden = true;
      // The click that follows the drop must not open the page.
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 0);
      if (!drop || !d.target) return;
      swapPages(d.slot, slotOfCard(d.target));
    }

    var suppressClick = false;
    document.addEventListener("click", function (e) {
      if (suppressClick) {
        e.stopPropagation();
        e.preventDefault();
        suppressClick = false;
      }
    }, true);

    document.querySelectorAll(".sheet .cell").forEach(function (card) {
      card.addEventListener("pointerdown", function (e) {
        if (drag || e.button !== 0 || card.querySelector(".cell-inner.editing")) return;
        drag = { card: card, slot: slotOfCard(card), pointerId: e.pointerId, x: e.clientX, y: e.clientY,
          touch: e.pointerType !== "mouse", active: false, target: null };
        if (!drag.touch) {
          e.preventDefault(); // no text selection or native image drag
          // That also keeps focus where it was, e.g. in the preset menu, and
          // then Del would go to the menu instead of clearing the page.
          var active = document.activeElement;
          if (active && active !== document.body && !card.contains(active)) active.blur();
        } else {
          drag.timer = setTimeout(function () {
            if (!drag) return;
            startDrag();
            moveDrag(drag.x, drag.y);
          }, 400);
        }
      });
      // Pictures on a page would start the browser's own drag.
      card.addEventListener("dragstart", function (e) {
        if (!card.querySelector(".cell-inner.editing")) e.preventDefault();
      });
    });
    document.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      var far = Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6;
      if (!drag.active) {
        if (!far) return;
        if (drag.touch) { endDrag(false); return; } // moved before the hold: a scroll
        startDrag();
      }
      e.preventDefault();
      moveDrag(e.clientX, e.clientY);
    });
    document.addEventListener("pointerup", function (e) {
      if (drag && e.pointerId === drag.pointerId) endDrag(true);
    });
    document.addEventListener("pointercancel", function (e) {
      if (drag && e.pointerId === drag.pointerId) endDrag(false);
    });
    // While a page is held on a touch screen, the finger moves it instead
    // of scrolling.
    document.addEventListener("touchmove", function (e) {
      if (drag && drag.active) e.preventDefault();
    }, { passive: false });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drag && drag.active) {
        e.preventDefault();
        endDrag(false);
      }
    });
    // A long press on touch screens opens the context menu otherwise.
    document.addEventListener("contextmenu", function (e) {
      if (drag) e.preventDefault();
    });

    var zoom = document.getElementById("zoom-select");
    var savedZoom = readPref("zoom");
    if (savedZoom && zoom.querySelector('option[value="' + savedZoom + '"]')) zoom.value = savedZoom;
    function syncZoom() {
      document.querySelector(".pages").style.setProperty("--zoom", zoom.value);
      writePref("zoom", zoom.value);
    }
    zoom.addEventListener("change", syncZoom);
    syncZoom();
  }

  // Mirrors Import MD's heading convention ("## 1") so a round trip through
  // Export MD -> Import MD reproduces the same content.
  function exportMd() {
    var pages = [];
    for (var n = 1; n <= 16; n++) pages.push(String(n));
    // The A5 spread mode goes first as a comment (hidden in markdown
    // viewers, before the first page heading so Import MD skips it as
    // text); importing the file sets the checkbox from it.
    var spreadOn = document.getElementById("spread-turn").checked;
    var text =
      "<!-- foldlet: a5-spread=" + (spreadOn ? "on" : "off") + " -->\n\n" +
      pages
        .map(function (page) {
          var slot = PAGE_TO_SLOT[page];
          return "## " + page + "\n\n" + cellEl(slot.side, slot.name).value;
        })
        .join("\n\n") + "\n";
    // Pictures the pages refer to, as markdown reference definitions: any
    // markdown viewer shows them, and Import MD reads them back.
    var used = {};
    text.replace(/\]\[(img-\d+)\]|\]\((img-\d+)\)|\{\{\s*poster\s+(img-\d+)/g, function (m, a, b, c) {
      used[a || b || c] = true;
    });
    var defs = Object.keys(used)
      .filter(function (id) {
        return images[id];
      })
      .map(function (id) {
        return "[" + id + "]: " + images[id];
      });
    if (defs.length) text += "\n" + defs.join("\n\n") + "\n";
    var blob = new Blob([text], { type: "text/markdown" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "content.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Reads a file as text, preferring UTF-8 but falling back to Windows-1252
  // ("ANSI") if the bytes aren't valid UTF-8. Plain reader.readAsText()
  // always assumes UTF-8 and silently turns every non-UTF-8 byte into "�",
  // which is exactly what happens to files saved by older Windows editors
  // (Notepad's pre-2019 default, many CSV/text exports) in the system's
  // legacy codepage — accented Latin letters (ë, é, etc.) are the first
  // casualty since they're the most common non-ASCII bytes in Western
  // European text.
  function readFileAsText(file, callback) {
    var reader = new FileReader();
    reader.onload = function () {
      var bytes = new Uint8Array(reader.result);
      var text;
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch (e) {
        text = new TextDecoder("windows-1252").decode(bytes);
      }
      callback(text);
    };
    reader.readAsArrayBuffer(file);
  }

  // A .md file is split into pages by headings that name a page number, e.g.:
  //   ## 8
  //   text for the front cover
  //
  //   ## 1
  //   text for page 1
  // Anything before the first recognized heading is ignored. If the same
  // page number appears more than once, the last section wins; the repeated
  // numbers are listed in result.duplicates so the caller can warn about it.
  function parseMarkdownSections(text) {
    var result = {};
    var duplicates = [];
    var currentPage = null;
    var buffer = [];
    var headingRe = /^#{1,6}\s+(1[0-6]|[1-9])\s*$/;

    function flush() {
      if (currentPage) {
        result[currentPage] = buffer.join("\n").replace(/^\n+|\n+$/g, "");
      }
      buffer = [];
    }

    text.split(/\r\n|\r|\n/).forEach(function (line) {
      var match = headingRe.exec(line.trim());
      if (match) {
        flush();
        currentPage = match[1];
        if (result.hasOwnProperty(currentPage) && duplicates.indexOf(currentPage) === -1) {
          duplicates.push(currentPage);
        }
      } else if (currentPage) {
        buffer.push(line);
      }
    });
    flush();
    return { sections: result, duplicates: duplicates };
  }

  function importMdFile(file) {
    readFileAsText(file, function (text) {
      // Picture definitions ("[img-1]: data:image/...") are taken out before
      // the split into pages, wherever they are in the file.
      var newImages = {};
      text = text
        .split(/\r\n|\r|\n/)
        .filter(function (line) {
          var def = /^\[(img-\d+)\]:\s*(data:image\/\S+)\s*$/.exec(line.trim());
          if (def) newImages[def[1]] = def[2];
          return !def;
        })
        .join("\n");
      var parsed = parseMarkdownSections(text);
      var sections = withIceToday(withSpreadMode(withSpreadBack(parsed.sections), spreadModeOf(text)));
      if (Object.keys(sections).length === 0) {
        alert(t('No page headings found. Mark each section with a heading naming the page number, e.g. "## 1".'));
        return;
      }
      // Pages without a matching heading in the file are blanked — the .md
      // file defines the whole booklet.
      images = newImages;
      SLOTS.forEach(function (slot) {
        var page = String(PAGE_NUMBERS[slot.side][slot.name]);
        cellEl(slot.side, slot.name).value = sections[page] || "";
      });
      renderAllCells();
      if (parsed.duplicates.length) {
        alert(
          t("Some page numbers appear more than once: ") +
            parsed.duplicates.map(function (n) { return "## " + n; }).join(", ") +
            t(".\nOnly the last section with each number was used; the earlier ones were dropped. Check the page numbering in the file.")
        );
      }
    });
  }

  function init() {
    // The ICE card's date starts at today.
    document.getElementById("ice-date").value = todayIso();
    var bookletSelect = document.getElementById("booklet-select");
    bookletSelect.addEventListener("change", function () {
      var key = bookletSelect.value;
      bookletSelect.value = "";
      if (key) loadBooklet(key);
    });
    document.getElementById("btn-clear").addEventListener("click", clearAll);
    document.getElementById("btn-export-md").addEventListener("click", exportMd);
    document.getElementById("btn-print").addEventListener("click", function () {
      renderAllCells();
      window.print();
    });
    window.addEventListener("beforeprint", renderAllCells);

    var showPageNumbers = document.getElementById("show-page-numbers");
    function syncPageNumberVisibility() {
      document.body.classList.toggle("hide-page-numbers", !showPageNumbers.checked);
    }
    showPageNumbers.addEventListener("change", syncPageNumberVisibility);
    // Sync on load too: browsers sometimes restore a checkbox's checked
    // state from before a reload, overriding the HTML's `checked`
    // attribute, so the display could otherwise start out of sync with
    // whatever the checkbox actually shows.
    syncPageNumberVisibility();

    // Without the back side, pages 9-16 are hidden on screen and not
    // printed (one A4 page). Their text is kept, and Export MD still saves it.
    var showBack = document.getElementById("show-back");
    if (readPref("showBack") === "0") showBack.checked = false;
    function syncBackSide() {
      document.body.classList.toggle("no-back", !showBack.checked);
      if (!showBack.checked && selected.side === "back") {
        selectPage("front", "B1");
        syncPresetSelect();
      }
    }
    showBack.addEventListener("change", function () {
      writePref("showBack", showBack.checked ? "1" : "0");
      syncBackSide();
    });
    syncBackSide();

    SLOTS.forEach(function (slot) {
      cellEl(slot.side, slot.name).addEventListener("focus", function () {
        enterEditMode(slot.side, slot.name);
      });
      cellEl(slot.side, slot.name).addEventListener("blur", function () {
        if (!document.hasFocus()) return;
        exitEditMode(slot.side, slot.name);
      });
      // A preset page is only selected: it's set up in the Preset panel
      // ("Edit as text" there opens its line). Other pages open for typing.
      printEl(slot.side, slot.name).addEventListener("click", function (e) {
        if (wyIs(slot.side, slot.name)) return;
        if (presetPage(cellEl(slot.side, slot.name).value)) {
          selectPage(slot.side, slot.name);
          syncPresetSelect();
        } else {
          focusCellForEditing(slot.side, slot.name, { x: e.clientX, y: e.clientY });
        }
      });
      wyListen(printEl(slot.side, slot.name));
      // A click on the page number only selects the page (closing it if
      // it's open), so Del can clear a page with your own text too.
      cellEl(slot.side, slot.name).closest(".cell-inner").querySelector(".cell-label").addEventListener("click", function () {
        if (currentEditingSlot) exitEditMode(currentEditingSlot.side, currentEditingSlot.name);
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
        selectPage(slot.side, slot.name);
        syncPresetSelect();
      });
    });

    // Primary exit mechanism: any click outside the currently-editing cell
    // exits it. Capture phase so this runs before the click that entered a
    // *different* cell's edit mode (see focusCellForEditing above).
    document.addEventListener(
      "click",
      function (e) {
        if (!currentEditingSlot) return;
        // Formatting buttons act on the page being edited, so they keep it open.
        if (e.target.closest("[data-keep-edit]")) return;
        var wrapper = cellEl(currentEditingSlot.side, currentEditingSlot.name).closest(".cell-inner");
        if (!wrapper.contains(e.target)) {
          exitEditMode(currentEditingSlot.side, currentEditingSlot.name);
        }
      },
      true
    );

    var mdInput = document.getElementById("file-import-md");
    document.getElementById("btn-import-md").addEventListener("click", function () {
      mdInput.click();
    });
    mdInput.addEventListener("change", function () {
      if (mdInput.files && mdInput.files[0]) {
        importMdFile(mdInput.files[0]);
      }
      mdInput.value = "";
    });

    document.getElementById("preset-select").addEventListener("change", function () {
      syncPresetOptions();
      applyPresetToCell();
      // "Blank page" opens the page for typing.
      var slot = selectedSlot();
      if (!document.getElementById("preset-select").value && !ownText(cellEl(slot.side, slot.name).value)) {
        focusCellForEditing(slot.side, slot.name);
      }
    });
    document.getElementById("btn-edit-text").addEventListener("click", function () {
      focusCellForEditing(selected.side, selected.name, { asText: true });
    });
    ["decision-topic", "wheel-areas", "expenses-names", "cornell-topic"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", function () {
        syncPresetOptions();
        applyPresetToCell();
      });
    });
    selectPage(selected.side, selected.name);
    document.getElementById("btn-apply-preset").addEventListener("click", applyPresetToCell);
    document.getElementById("btn-new-mandala").addEventListener("click", applyPresetToCell);
    document.getElementById("btn-new-sudoku").addEventListener("click", applyPresetToCell);
    document.getElementById("btn-new-maze").addEventListener("click", applyPresetToCell);
    document.getElementById("poster-kind").addEventListener("change", function () {
      syncPresetOptions();
      applyPresetToCell();
    });
    document.getElementById("poster-fit").addEventListener("change", applyPresetToCell);
    document.getElementById("btn-new-poster").addEventListener("click", function () {
      posterSeed = null;
      applyPresetToCell();
    });
    var posterFile = document.getElementById("poster-file");
    document.getElementById("btn-poster-picture").addEventListener("click", function () {
      posterFile.click();
    });
    posterFile.addEventListener("change", function () {
      var file = posterFile.files && posterFile.files[0];
      posterFile.value = "";
      if (!file) return;
      readImageFile(file, function (dataUrl) {
        posterPicture = addImage(dataUrl);
        document.getElementById("preset-select").value = "poster";
        document.getElementById("poster-kind").value = "picture";
        syncPresetOptions();
        applyPresetToCell();
      });
    });
    // The QR / barcode list: any edit applies; rows come and go.
    setCodeRows([]);
    var codeList = document.getElementById("code-list");
    codeList.addEventListener("change", function (e) {
      if (e.target.classList.contains("code-kind")) applyPresetToCell();
    });
    codeList.addEventListener("input", function (e) {
      if (e.target.tagName === "INPUT") applyPresetToCell();
    });
    codeList.addEventListener("click", function (e) {
      var btn = e.target.closest(".code-remove");
      if (!btn) return;
      var i = codeRows().indexOf(btn.closest(".code-row"));
      var codes = codeRowValues();
      codes.splice(i, 1);
      setCodeRows(codes);
      applyPresetToCell();
    });
    document.getElementById("btn-add-code").addEventListener("click", function () {
      var codes = codeRowValues();
      var last = codes[codes.length - 1];
      codes.push({ kind: last ? last.kind : "barcode", data: "", caption: "" });
      setCodeRows(codes);
      applyPresetToCell();
      var rows = codeRows();
      rows[rows.length - 1].querySelector(".code-data").focus();
    });
    document.getElementById("spread-turn").addEventListener("change", function (e) {
      setSpreadTurn(e.target.checked);
      var showBack = document.getElementById("show-back");
      if (e.target.checked && !showBack.checked) {
        showBack.checked = true;
        showBack.dispatchEvent(new Event("change"));
      }
      syncPresetSelect();
    });
    ["sudoku-level", "sudoku-count", "yatzy-players", "paper-step", "expenses-people", "ice-blood", "ice-date", "staff-count", "storyboard-count"].forEach(function (id) {
      document.getElementById(id).addEventListener("change", applyPresetToCell);
    });
    ["ice-relation", "ice-allergy", "ice-conditions", "ice-organs"].forEach(function (id) {
      document.getElementById(id).addEventListener("change", function () {
        syncPresetOptions();
        applyPresetToCell();
      });
    });
    ["ice-name", "ice-contact", "ice-relation-other", "ice-phone",
      "ice-allergy-text", "ice-conditions-text"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", applyPresetToCell);
    });
    ["opening-num", "opening-part", "opening-notation"].forEach(function (id) {
      document.getElementById(id).addEventListener("change", applyPresetToCell);
    });
    document.getElementById("chess-kind").addEventListener("change", function () {
      syncPresetOptions();
      applyPresetToCell();
    });
    ["chess-fen", "chess-caption"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", applyPresetToCell);
    });
    // The crossword menu lists what web/puzzles-ru.js has, with themes;
    // the word search takes a number.
    puzzleList("crossword").forEach(function (p, i) {
      var opt = document.createElement("option");
      opt.value = String(i + 1);
      opt.textContent = "№ " + (i + 1) + (p.theme ? " · " + p.theme : "");
      document.getElementById("crossword-num").appendChild(opt);
    });
    document.getElementById("filword-num").max = String(puzzleList("filword").length);
    ["crossword-num", "crossword-part", "filword-num", "filword-part"].forEach(function (id) {
      document.getElementById(id).addEventListener("change", applyPresetToCell);
    });
    // Out of range (99, empty) becomes the nearest number once the field is left.
    document.getElementById("filword-num").addEventListener("change", function (e) {
      e.target.value = Math.min(Math.max(parseInt(e.target.value, 10) || 1, 1), puzzleList("filword").length);
    });
    document.getElementById("filword-num").addEventListener("input", function (e) {
      if (+e.target.value >= 1 && +e.target.value <= puzzleList("filword").length) applyPresetToCell();
    });
    // A new ruling starts from its own default step.
    document.getElementById("paper-kind").addEventListener("change", function (e) {
      document.getElementById("paper-step").value = PAPER_STEP[e.target.value];
      applyPresetToCell();
    });
    var today = new Date();
    setCalendarInputs(today.getFullYear(), today.getMonth(), today.getDate());
    document.getElementById("cal-start").value = localeWeekStart();
    ["cal-view", "cal-start", "cal-month", "cal-year", "cal-date"].forEach(function (id) {
      document.getElementById(id).addEventListener("change", function (e) {
        calendarInputChanged(e);
        syncPresetOptions();
        applyPresetToCell();
      });
    });
    ["tracker-start-time", "tracker-start-date"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", function (e) {
        e.target.dataset.touched = "1";
      });
    });
    // Tracker options re-apply the tracker as they change.
    document.getElementById("tracker-done").addEventListener("input", applyPresetToCell);
    document.getElementById("btn-tracker-now").addEventListener("click", function () {
      document.getElementById("tracker-done").value = String(trackerDoneByNow());
      applyPresetToCell();
    });
    // The length applies once typed (change, not input), so typing "365"
    // doesn't lay out 3 and 36 pages on the way.
    document.getElementById("tracker-length").addEventListener("input", syncTrackerPages);
    ["tracker-unit", "tracker-length", "tracker-shape", "tracker-start-time", "tracker-start-date", "tracker-marks", "tracker-hints", "tracker-done"].forEach(function (id) {
      document.getElementById(id).addEventListener("change", function () {
        syncPresetOptions();
        applyPresetToCell();
      });
    });
    var editAsText = document.getElementById("edit-as-text");
    if (readPref("editAsText") === "1") editAsText.checked = true;
    editAsText.addEventListener("change", function () {
      writePref("editAsText", editAsText.checked ? "1" : "0");
    });
    var askReplace = document.getElementById("ask-replace");
    if (readPref("askReplace") === "0") askReplace.checked = false;
    askReplace.addEventListener("change", function () {
      writePref("askReplace", askReplace.checked ? "1" : "0");
    });
    initChrome();

    loadBooklet("demo", true);
    setLanguage(readPref("lang") || "en");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
