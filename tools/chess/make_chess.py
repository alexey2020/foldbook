"""Builds web/chess.js: the cburnett pieces and Foldlet's chess openings.

    python -X utf8 tools/chess/make_chess.py   (needs: pip install chess)

Every opening line is played through python-chess, so an illegal or
mistyped move stops the build. For each move the script stores the short
(SAN) and the full ("Ng1-f3") notation with English piece letters; the app
swaps in the site language's letters. The diagram is the position after
the opening's defining moves (`key` plies).
"""
import io, json, os, re

import chess

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "web", "chess.js")

# Ideas: per language, [white, black, note]. Piece letters in the texts
# follow each language (ru: Кр Ф Л С К, en: K Q R B N, eo: R D T K Ĉ).
OPENINGS = [
    {
        "eco": "C50",
        "name": {"ru": "Итальянская партия", "en": "Italian Game", "eo": "Itala ludo"},
        "moves": "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O",
        "key": 6,
        "ideas": {
            "ru": ["Слон c4 нацелен на слабый пункт f7. Белые спокойно развиваются и готовят c3 и d4, чтобы занять центр.",
                   "Слон c5 так же бьёт по f2. Чёрные быстро выводят фигуры, рокируют и держат пешку e5.",
                   "Не выводите рано ферзя и не тратьте ходы на пешки по краям: сначала фигуры и рокировка."],
            "en": ["The bishop on c4 aims at the weak f7 square. White develops calmly and prepares c3 and d4 to take the centre.",
                   "The bishop on c5 hits f2 the same way. Black develops quickly, castles and holds the e5 pawn.",
                   "Don't bring the queen out early or spend moves on edge pawns: pieces and castling come first."],
            "eo": ["La kuriero sur c4 celas la malfortan kampon f7. Blanko trankvile evoluas kaj preparas c3 kaj d4 por okupi la centron.",
                   "La kuriero sur c5 same atakas f2. Nigro rapide evoluigas la pecojn, rokas kaj tenas la peonon e5.",
                   "Ne elirigu la damon frue kaj ne perdu movojn per randaj peonoj: unue la pecoj kaj la roko."],
        },
    },
    {
        "eco": "C84",
        "name": {"ru": "Испанская партия", "en": "Ruy Lopez (Spanish Game)", "eo": "Hispana ludo"},
        "moves": "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O",
        "key": 5,
        "ideas": {
            "ru": ["Слон b5 давит на коня c6, который защищает пешку e5. Белые получают долгое давление и готовят c3 и d4.",
                   "Ход 3...a6 сразу спрашивает слона. Ходами ...b5 и ...d6 чёрные прогоняют его и держат прочный центр.",
                   "Одно из самых старых и глубоких начал: его играют от новичков до чемпионов мира."],
            "en": ["The bishop on b5 presses the c6 knight, the defender of e5. White gets lasting pressure and prepares c3 and d4.",
                   "3...a6 questions the bishop at once. With ...b5 and ...d6 Black chases it away and keeps a solid centre.",
                   "One of the oldest and deepest openings, played by beginners and world champions alike."],
            "eo": ["La kuriero sur b5 premas la ĉevalon c6, kiu defendas e5. Blanko ricevas longan premon kaj preparas c3 kaj d4.",
                   "3...a6 tuj demandas la kurieron. Per ...b5 kaj ...d6 nigro forpelas ĝin kaj tenas solidan centron.",
                   "Unu el la plej malnovaj kaj profundaj malfermaĵoj: ĝin ludas komencantoj kaj mondĉampionoj."],
        },
    },
    {
        "eco": "C45",
        "name": {"ru": "Шотландская партия", "en": "Scotch Game", "eo": "Skota ludo"},
        "moves": "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7",
        "key": 5,
        "ideas": {
            "ru": ["Ход 3.d4 сразу вскрывает центр. После размена белый конь стоит в центре на d4, а пространство у белых.",
                   "Чёрные сразу атакуют коня d4: ...Сc5 и ...Фf6 — или ...Кf6 с давлением на пешку e4.",
                   "Позиция открытая: решают быстрое развитие и активные фигуры."],
            "en": ["3.d4 opens the centre at once. After the exchange White's knight sits on d4 and White has more space.",
                   "Black attacks the d4 knight right away: ...Bc5 and ...Qf6, or ...Nf6 hitting the e4 pawn.",
                   "An open position: quick development and active pieces decide."],
            "eo": ["3.d4 tuj malfermas la centron. Post la interŝanĝo la blanka ĉevalo staras sur d4, kaj blanko havas pli da spaco.",
                   "Nigro tuj atakas la ĉevalon d4: ...Kc5 kaj ...Df6, aŭ ...Ĉf6 kontraŭ la peono e4.",
                   "Malfermita pozicio: decidas rapida evoluo kaj aktivaj pecoj."],
        },
    },
    {
        "eco": "B90",
        "name": {"ru": "Сицилианская защита", "en": "Sicilian Defence", "eo": "Sicilia defendo"},
        "moves": "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6",
        "key": 2,
        "ideas": {
            "ru": ["Белые вскрывают игру ходом d4, быстро развиваются и часто атакуют на королевском фланге.",
                   "Пешка c5 меняется на центральную d4: у чёрных лишняя центральная пешка и полуоткрытая линия «c». Ход ...a6 (вариант Найдорфа) готовит ...e5 или ...b5.",
                   "Самая популярная защита против 1.e4: острая игра, атаки на разных флангах."],
            "en": ["White opens the game with d4, develops fast and often attacks on the kingside.",
                   "The c5 pawn is traded for White's central d4 pawn: Black keeps an extra centre pawn and the half-open c-file. 5...a6 (the Najdorf) prepares ...e5 or ...b5.",
                   "The most popular reply to 1.e4: sharp play with attacks on opposite wings."],
            "eo": ["Blanko malfermas la ludon per d4, rapide evoluas kaj ofte atakas sur la reĝa flanko.",
                   "La peono c5 estas interŝanĝita kontraŭ la centra d4: nigro havas plian centran peonon kaj la duonmalfermitan linion c. 5...a6 (Najdorf) preparas ...e5 aŭ ...b5.",
                   "La plej populara respondo al 1.e4: akra ludo kun atakoj sur malsamaj flankoj."],
        },
    },
    {
        "eco": "C11",
        "name": {"ru": "Французская защита", "en": "French Defence", "eo": "Franca defendo"},
        "moves": "e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 f4 c5 Nf3 Nc6 Be3",
        "key": 4,
        "ideas": {
            "ru": ["Белые строят пешечную цепь d4–e5 и получают пространство. Ход f4 укрепляет её; план — атака на королевском фланге.",
                   "Чёрные подрывают цепь ходами ...c5 и ...f6 и бьют по её основанию d4. Слабость чёрных — слон c8, запертый пешкой e6.",
                   "Цепь пешек атакуют у основания: здесь это пешка d4."],
            "en": ["White builds the d4–e5 pawn chain and gains space. f4 supports it; the plan is a kingside attack.",
                   "Black undermines the chain with ...c5 and ...f6, hitting its base on d4. Black's weak spot is the c8 bishop, shut in by e6.",
                   "Attack a pawn chain at its base: here, the d4 pawn."],
            "eo": ["Blanko konstruas la peonĉenon d4–e5 kaj gajnas spacon. f4 subtenas ĝin; la plano estas atako sur la reĝa flanko.",
                   "Nigro subfosas la ĉenon per ...c5 kaj ...f6, atakante ĝian bazon d4. La malforta punkto de nigro estas la kuriero c8, enŝlosita de e6.",
                   "Ataku peonĉenon ĉe ĝia bazo: ĉi tie la peono d4."],
        },
    },
    {
        "eco": "B18",
        "name": {"ru": "Защита Каро — Канн", "en": "Caro-Kann Defence", "eo": "Defendo Caro-Kann"},
        "moves": "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7",
        "key": 4,
        "ideas": {
            "ru": ["У белых пространство и удобное развитие. Ход h4 гонит слона и отыгрывает место на королевском фланге.",
                   "Как и во французской, чёрные спорят за центр ходом ...d5, но светлопольный слон выходит на f5 раньше, чем ...e6.",
                   "Прочная и надёжная защита для тех, кто любит спокойную игру."],
            "en": ["White has space and easy development. h4 chases the bishop and gains room on the kingside.",
                   "As in the French, Black fights for the centre with ...d5, but the light-squared bishop gets out to f5 before ...e6.",
                   "A solid, reliable defence for those who like quieter games."],
            "eo": ["Blanko havas spacon kaj facilan evoluon. h4 forpelas la kurieron kaj gajnas lokon sur la reĝa flanko.",
                   "Kiel en la franca, nigro batalas por la centro per ...d5, sed la helkampa kuriero eliras al f5 antaŭ ...e6.",
                   "Solida kaj fidinda defendo por tiuj, kiuj ŝatas pli trankvilan ludon."],
        },
    },
    {
        "eco": "D58",
        "name": {"ru": "Ферзевый гамбит", "en": "Queen's Gambit Declined", "eo": "Damgambito (rifuzita)"},
        "moves": "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6",
        "key": 4,
        "ideas": {
            "ru": ["Пешка c4 предлагается, чтобы отвлечь пешку d5 из центра. Связка Сg5 давит на коня f6.",
                   "Чёрные не берут пешку и держат центр ходом ...e6. Ходы ...h6 и ...b6 готовят слона на b7 (система Тартаковера).",
                   "Это не настоящая жертва: если взять на c4, белые обычно легко отыгрывают пешку."],
            "en": ["The c4 pawn is offered to lure the d5 pawn away from the centre. The pin Bg5 presses the f6 knight.",
                   "Black declines and holds the centre with ...e6. ...h6 and ...b6 prepare the bishop on b7 (the Tartakower system).",
                   "Not a real sacrifice: if Black takes on c4, White usually wins the pawn back easily."],
            "eo": ["La peono c4 estas proponita por forlogi la peonon d5 el la centro. La alpinglo Kg5 premas la ĉevalon f6.",
                   "Nigro rifuzas kaj tenas la centron per ...e6. ...h6 kaj ...b6 preparas la kurieron sur b7 (sistemo de Tartakower).",
                   "Ne vera ofero: se nigro prenas sur c4, blanko kutime facile reakiras la peonon."],
        },
    },
    {
        "eco": "D17",
        "name": {"ru": "Славянская защита", "en": "Slav Defence", "eo": "Slava defendo"},
        "moves": "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4",
        "key": 4,
        "ideas": {
            "ru": ["Белые давят на центр пешкой c4 и конями. Ход a4 не даёт чёрным удержать пешку c4 ходом ...b5.",
                   "Пешка c6 поддерживает d5 и не запирает светлопольного слона: он выходит на f5 раньше, чем ...e6.",
                   "После ...dxc4 чёрные отдают пешку обратно, но получают свободное развитие."],
            "en": ["White presses the centre with the c4 pawn and the knights. a4 stops Black from keeping the c4 pawn with ...b5.",
                   "The c6 pawn supports d5 without shutting in the light-squared bishop: it gets out to f5 before ...e6.",
                   "After ...dxc4 Black gives the pawn back but gets free development."],
            "eo": ["Blanko premas la centron per la peono c4 kaj la ĉevaloj. a4 malhelpas al nigro teni la peonon c4 per ...b5.",
                   "La peono c6 subtenas d5 sen enŝlosi la helkampan kurieron: ĝi eliras al f5 antaŭ ...e6.",
                   "Post ...dxc4 nigro redonas la peonon, sed ricevas liberan evoluon."],
        },
    },
    {
        "eco": "E97",
        "name": {"ru": "Староиндийская защита", "en": "King's Indian Defence", "eo": "Reĝhinda defendo"},
        "moves": "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7",
        "key": 8,
        "ideas": {
            "ru": ["Белые занимают центр пешками c4, d4 и e4 и получают пространство. Типичный план — наступление на ферзевом фланге (c5).",
                   "Чёрные сначала прячут короля (слон g7, рокировка), потом бьют по центру ходом ...e5. После d5 — пешечная атака ...f5 на короля.",
                   "Атаки на разных флангах: решает каждый темп."],
            "en": ["White takes the centre with pawns on c4, d4 and e4 and gains space. The typical plan is a queenside push (c5).",
                   "Black first tucks the king away (bishop on g7, castling), then strikes at the centre with ...e5. After d5 comes the ...f5 pawn storm.",
                   "Attacks on opposite wings: every tempo counts."],
            "eo": ["Blanko okupas la centron per peonoj sur c4, d4 kaj e4 kaj gajnas spacon. La tipa plano estas antaŭeniro sur la dama flanko (c5).",
                   "Nigro unue kaŝas la reĝon (kuriero sur g7, roko), poste batas la centron per ...e5. Post d5 venas la peona atako ...f5.",
                   "Atakoj sur malsamaj flankoj: ĉiu tempo gravas."],
        },
    },
    {
        "eco": "D02",
        "name": {"ru": "Лондонская система", "en": "London System", "eo": "Londona sistemo"},
        "moves": "d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3",
        "key": 3,
        "ideas": {
            "ru": ["Простая система: слон f4, пешки d4, e3 и c3, конь d2. Почти одна и та же расстановка против любого ответа.",
                   "Чёрные удобно развиваются и подрывают центр ходом ...c5. Ход ...Сd6 предлагает размен активного слона белых.",
                   "Удобна для начинающих: мало теории и понятные планы."],
            "en": ["A simple system: bishop on f4, pawns on d4, e3 and c3, knight on d2. Much the same setup against almost anything.",
                   "Black develops comfortably and hits the centre with ...c5. ...Bd6 offers to trade White's active bishop.",
                   "Good for beginners: little theory and clear plans."],
            "eo": ["Simpla sistemo: kuriero sur f4, peonoj sur d4, e3 kaj c3, ĉevalo sur d2. Preskaŭ la sama aranĝo kontraŭ ĉio.",
                   "Nigro komforte evoluas kaj batas la centron per ...c5. ...Kd6 proponas interŝanĝi la aktivan blankan kurieron.",
                   "Taŭga por komencantoj: malmulte da teorio kaj klaraj planoj."],
        },
    },
]


def piece_symbols():
    out = {}
    for kind in "kqrbnp":
        for color, c in (("l", "w"), ("d", "b")):
            src = io.open(os.path.join(HERE, "cburnett", "Chess_%s%st45.svg" % (kind, color)), encoding="utf-8").read()
            body = re.search(r"<svg[^>]*>(.*)</svg>", src, re.S).group(1)
            body = re.sub(r'\s+id="[^"]*"', "", body)
            body = re.sub(r"\s+", " ", body).strip()
            out[c + kind.upper()] = body
    return out


def long_move(board, move):
    if board.is_castling(move):
        s = "O-O" if chess.square_file(move.to_square) > chess.square_file(move.from_square) else "O-O-O"
    else:
        piece = board.piece_at(move.from_square)
        letter = "" if piece.piece_type == chess.PAWN else piece.symbol().upper()
        sep = "x" if board.is_capture(move) else "-"
        s = letter + chess.square_name(move.from_square) + sep + chess.square_name(move.to_square)
        if move.promotion:
            s += chess.piece_symbol(move.promotion).upper()
    board.push(move)
    if board.is_checkmate():
        s += "#"
    elif board.is_check():
        s += "+"
    board.pop()
    return s


def main():
    data = []
    for op in OPENINGS:
        board = chess.Board()
        moves, fen = [], None
        for i, san in enumerate(op["moves"].split()):
            move = board.parse_san(san)  # raises on an illegal move
            moves.append([board.san(move), long_move(board, move)])
            board.push(move)
            if i + 1 == op["key"]:
                fen = board.board_fen()
        assert fen, op["name"]["en"]
        for lang in ("ru", "en", "eo"):
            assert len(op["ideas"][lang]) == 3
        data.append({"eco": op["eco"], "name": op["name"], "key": op["key"], "fen": fen,
                     "moves": moves, "ideas": op["ideas"]})
    js = ("// Generated by tools/chess/make_chess.py; don't edit by hand.\n"
          "// pieces: the cburnett set by Colin M.L. Burnett, CC BY-SA 3.0,\n"
          "// https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces\n"
          "window.FOLDLET_CHESS = " + json.dumps({"pieces": piece_symbols(), "openings": data},
                                                  ensure_ascii=False, separators=(",", ":")) + ";\n")
    io.open(OUT, "w", encoding="utf-8", newline="\n").write(js)
    for op in data:
        print(op["eco"], op["name"]["en"], len(op["moves"]), "plies; diagram after", op["key"], ":", op["fen"])
    print("bytes:", len(js.encode("utf-8")))


if __name__ == "__main__":
    main()
