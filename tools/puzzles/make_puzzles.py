"""Builds Foldlet's ready-made Russian crosswords and word searches.

    python -X utf8 tools/puzzles/make_puzzles.py

Reads crosswords-ru.md (crosswords: one per "## Тема", lines
"СЛОВО — вопрос") and words-ru.md (word searches, same format) and writes
web/puzzles-ru.js: window.FOLDLET_PUZZLES = {crosswords, filwords}.
The output is deterministic (fixed seeds), so rerunning it gives the same
puzzles unless a list changes. Word searches still replay the old
words-ru.md crossword pass first, so their numbers stay as they were.

Crossword: words placed freely, crossing at shared letters, never touching
side by side; the best of many random attempts is kept (most words, most
crossings, smallest area). Word search: words run right, down or
diagonally down-right, the rest filled with random letters.
"""
import io, json, os, random, re

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "words-ru.md")
CW_SRC = os.path.join(HERE, "crosswords-ru.md")
OUT = os.path.join(HERE, "..", "..", "web", "puzzles-ru.js")

N_CROSSWORDS = 50
N_FILWORDS = 50
CW_MAX_W, CW_MAX_H = 12, 14     # crossword grid limits, cells
CW_TARGET = 13                  # stop adding words here (old pass)
CW_THEMED_TARGET = 18           # words per crossword from crosswords-ru.md
CW_CLUE_CHARS = 720             # clue text that fits the clues page
FW_W, FW_H = 10, 11             # word search grid
FW_WORDS = 10

rng = random.Random(20261129)
cw_rng = random.Random(20261204)

# Hand-made crosswords, added after the generated ones (so their numbers
# don't shift): [word, clue, x, y, dir].
HANDMADE = [
    {"theme": "По мотивам поэзии Пушкина", "w": 5, "h": 7, "words": [
        ["ГРОЗИТ", "А мать чего ему в окно?", 3, 0, 1],
        ["ОКНО", "А мать грозит ему во что?", 0, 2, 0],
        ["ЕМУ", "А мать грозит кому в окно?", 1, 4, 1],
        ["МАТЬ", "А кто грозит ему в окно?", 1, 5, 0],
    ]},
]


def load(src=SRC):
    themes = []
    for line in io.open(src, encoding="utf-8"):
        line = line.rstrip()
        if line.startswith("## "):
            themes.append((line[3:].strip(), []))
            continue
        m = re.match(r"^([А-ЯЁ]+) — (.+)$", line)
        if m and themes:
            themes[-1][1].append((norm(m.group(1)), m.group(2)))
    return themes


def norm(w):
    return w.replace("Ё", "Е")


# ---------- crossword

def layout(pool, attempts=400, target=CW_TARGET, clue_chars=None):
    """pool: [(word, clue)]. Returns the best placement found:
    [(word, clue, x, y, dir)] with dir 0 = across, 1 = down, normalized
    so the top-left cell is (0, 0)."""
    best, best_score = None, None
    for _ in range(attempts):
        order = sorted(pool, key=lambda t: -len(t[0]) + rng.random() * 4)
        cells = {}       # (x, y) -> letter
        dirs = {}        # (x, y) -> set of dirs through it
        placed = []
        box = [0, 0, 0, 0]  # minx, miny, maxx, maxy
        crossings = 0

        def fits(w, sx, sy, d):
            dx, dy = (1, 0) if d == 0 else (0, 1)
            if (sx - dx, sy - dy) in cells or (sx + dx * len(w), sy + dy * len(w)) in cells:
                return -1
            cross = 0
            for i, ch in enumerate(w):
                c = (sx + dx * i, sy + dy * i)
                if c in cells:
                    if cells[c] != ch or d in dirs[c]:
                        return -1
                    cross += 1
                else:
                    if (c[0] + dy, c[1] + dx) in cells or (c[0] - dy, c[1] - dx) in cells:
                        return -1
            nb = [min(box[0], sx), min(box[1], sy), max(box[2], sx + dx * (len(w) - 1)), max(box[3], sy + dy * (len(w) - 1))]
            if nb[2] - nb[0] + 1 > CW_MAX_W or nb[3] - nb[1] + 1 > CW_MAX_H:
                return -1
            return cross

        def put(w, clue, sx, sy, d):
            dx, dy = (1, 0) if d == 0 else (0, 1)
            for i, ch in enumerate(w):
                c = (sx + dx * i, sy + dy * i)
                cells[c] = ch
                dirs.setdefault(c, set()).add(d)
            box[0], box[1] = min(box[0], sx), min(box[1], sy)
            box[2], box[3] = max(box[2], sx + dx * (len(w) - 1)), max(box[3], sy + dy * (len(w) - 1))
            placed.append((w, clue, sx, sy, d))

        first = None
        for t in order:
            if len(norm(t[0])) <= CW_MAX_W:
                first = t
                break
        put(norm(first[0]), first[1], 0, 0, 0)
        used = {first[0]}
        progress = True
        while progress and len(placed) < target:
            progress = False
            for word, clue in order:
                if word in used or len(placed) >= target:
                    continue
                if clue_chars and sum(len(p[1]) + 4 for p in placed) + len(clue) + 4 > clue_chars:
                    continue
                w = norm(word)
                cands = []
                for (x, y), ch in list(cells.items()):
                    for i, wc in enumerate(w):
                        if wc != ch:
                            continue
                        for d in (0, 1):
                            sx, sy = (x - i, y) if d == 0 else (x, y - i)
                            cr = fits(w, sx, sy, d)
                            if cr > 0:
                                cands.append((cr, rng.random(), sx, sy, d))
                if cands:
                    cands.sort(reverse=True)
                    cr, _, sx, sy, d = cands[0]
                    put(w, clue, sx, sy, d)
                    crossings += cr
                    used.add(word)
                    progress = True
        wdt, hgt = box[2] - box[0] + 1, box[3] - box[1] + 1
        score = (len(placed), crossings, -wdt * hgt)
        if best_score is None or score > best_score:
            best_score = score
            best = [(w, c, x - box[0], y - box[1], d) for (w, c, x, y, d) in placed], wdt, hgt
    return best


def pick(words, usage, n):
    """n words, the least used first (random among equals)."""
    ws = sorted(words, key=lambda t: (usage[t[0]], rng.random()))
    return ws[:n]


def crosswords(themes):
    allw = [t for _, ws in themes for t in ws]
    usage = {w: 0 for w, _ in allw}
    out = []
    for name, ws in themes:
        placed, w, h = layout(ws)
        for t in placed:
            usage[t[0]] += 1
        out.append({"theme": name, "w": w, "h": h, "words": placed})
    while len(out) < N_CROSSWORDS:
        pool = pick(allw, usage, 22)
        placed, w, h = layout(pool)
        for t in placed:
            usage[t[0]] += 1
        out.append({"theme": "", "w": w, "h": h, "words": placed})
    # Themed and mixed ones alternate: 1 themed, 2 mixed, ...
    themed = [c for c in out if c["theme"]]
    mixed = [c for c in out if not c["theme"]]
    order = []
    while themed or mixed:
        if themed:
            order.append(themed.pop(0))
        for _ in range(2):
            if mixed:
                order.append(mixed.pop(0))
    return order, usage


# ---------- word search

# Rough Russian letter frequencies for the filler.
FREQ = "ОООООООООООЕЕЕЕЕЕЕЕАААААААААИИИИИИИНННННННТТТТТТСССССРРРРРВВВВЛЛЛЛККККММММДДДППППУУУЯЯЫЫЬЬГГЗЗББЧЙХЖШЮЦЩЭФ"
FW_DIRS = [(1, 0), (0, 1), (1, 1)]


def filword(pool):
    for _ in range(200):
        grid = [[None] * FW_W for _ in range(FW_H)]
        placed = []
        for word, _clue in sorted(pool, key=lambda t: -len(t[0])):
            w = norm(word)
            if len(placed) >= FW_WORDS:
                break
            # A word inside another (НОС / НОСКИ) would be found twice.
            if any(w in p[0] or p[0] in w for p in placed):
                continue
            opts = []
            for dx, dy in FW_DIRS:
                for y in range(FW_H):
                    for x in range(FW_W):
                        ex, ey = x + dx * (len(w) - 1), y + dy * (len(w) - 1)
                        if ex >= FW_W or ey >= FW_H:
                            continue
                        ok, overlap = True, 0
                        for i, ch in enumerate(w):
                            g = grid[y + dy * i][x + dx * i]
                            if g is not None and g != ch:
                                ok = False
                                break
                            overlap += g == ch
                        if ok and overlap < 2:
                            opts.append((overlap, rng.random(), x, y, dx, dy))
            if not opts:
                continue
            # Prefer a mix: sometimes overlap, mostly not; vary directions.
            # Mostly apart, sometimes sharing a letter.
            shared = [o for o in opts if o[0] == 1]
            _, _, x, y, dx, dy = rng.choice(shared) if shared and rng.random() < 0.35 else rng.choice(opts)
            for i, ch in enumerate(w):
                grid[y + dy * i][x + dx * i] = ch
            placed.append((w, x, y, dx, dy))
        if len(placed) < FW_WORDS:
            continue
        for row in grid:
            for i in range(FW_W):
                if row[i] is None:
                    row[i] = rng.choice(FREQ)
        text = ["".join(r) for r in grid]
        # No listed word may appear a second time by chance.
        lines = []
        for dx, dy in FW_DIRS:
            for sy in range(FW_H):
                for sx in range(FW_W):
                    if sx - dx < 0 or sy - dy < 0:
                        s, x, y = "", sx, sy
                        while x < FW_W and y < FW_H:
                            s += text[y][x]
                            x += dx
                            y += dy
                        lines.append(s)
        if all(sum(l.count(w) for l in lines) == 1 for w, *_ in placed):
            return {"w": FW_W, "h": FW_H, "grid": "".join(text), "words": placed}
    raise SystemExit("could not build a word search")


def filwords(themes, usage):
    allw = [t for _, ws in themes for t in ws if len(norm(t[0])) <= FW_W]
    use = {w: 0 for w, _ in allw}
    out = []
    while len(out) < N_FILWORDS:
        pool = pick(allw, use, 16)
        f = filword(pool)
        for w, *_ in f["words"]:
            use[w] += 1
        out.append(f)
    return out


def themed_crosswords(themes):
    """One crossword per theme of crosswords-ru.md, as many words as fit
    the grid and the clues page."""
    global rng
    old, rng = rng, cw_rng
    out = []
    for name, ws in themes:
        placed, w, h = layout(ws, attempts=1500, target=CW_THEMED_TARGET, clue_chars=CW_CLUE_CHARS)
        out.append({"theme": name, "w": w, "h": h, "words": placed})
    rng = old
    return out


def main():
    themes = load()
    # The old crosswords from words-ru.md are no longer published, but
    # building them keeps the random sequence, so word searches don't change.
    _old, usage = crosswords(themes)
    fws = filwords(themes, usage)
    cws = themed_crosswords(load(CW_SRC))
    data = {
        "crosswords": [{"theme": c["theme"], "w": c["w"], "h": c["h"],
                        "words": [[w, clue, x, y, d] for (w, clue, x, y, d) in c["words"]]} for c in cws] + HANDMADE,
        "filwords": [{"w": f["w"], "h": f["h"], "grid": f["grid"],
                      "words": [[w, x, y, dx, dy] for (w, x, y, dx, dy) in f["words"]]} for f in fws],
    }
    js = ("// Generated by tools/puzzles/make_puzzles.py from words-ru.md; don't edit by hand.\n"
          "// crosswords: words [word, clue, x, y, dir (0 across, 1 down)];\n"
          "// filwords: grid letters row by row, words [word, x, y, dx, dy].\n"
          "window.FOLDLET_PUZZLES = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
    io.open(OUT, "w", encoding="utf-8", newline="\n").write(js)
    n = [len(c["words"]) for c in cws]
    print("crosswords:", len(cws), "words per crossword min/avg/max:", min(n), round(sum(n) / len(n), 1), max(n))
    print("sizes:", sorted({(c["w"], c["h"]) for c in cws}))
    print("clue chars:", [sum(len(t[1]) for t in c["words"]) for c in cws])
    print("filwords:", len(fws), "bytes:", len(js.encode("utf-8")))


if __name__ == "__main__":
    main()
