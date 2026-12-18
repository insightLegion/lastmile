#!/usr/bin/env python3
"""LastMile explainer film: picture.

    python film.py picture.mp4          render the silent picture (1920x1080, 60 fps)
    python film.py --still 1100 f.png   write one frame as a PNG

All lengths come from data/india_hubs.txt with the same haversine formula as
src/graph.c. The tour orders are the output of
`./lastmile data/india_hubs.txt --start Nagpur`; the asserts below fail if they drift.
"""
import math, random, subprocess, sys
from pathlib import Path
import numpy as np
import skia

HERE = Path(__file__).resolve().parent
W, H, FPS = 1920, 1080, 60
BG, INK, YEL, GRN, RED, BLU, MUT, WHITE = (
    0xE9EDEE, 0x10202B, 0xFFC400, 0x0B6B4A, 0xD7263D, 0x2F6FDE, 0x6F7C85, 0xFFFFFF)

# ---------------------------------------------------------------- data
rows = [l.split() for l in open(HERE.parent / "data/india_hubs.txt")
        if l.strip() and l[0] != "#" and not l.startswith("metric")]
NAME = [r[0] for r in rows]
LAT = [float(r[1]) for r in rows]
LON = [float(r[2]) for r in rows]
N = len(NAME)


def hav(a, b):
    r = math.pi / 180
    h = (math.sin((LAT[b] - LAT[a]) * r / 2) ** 2 + math.cos(LAT[a] * r)
         * math.cos(LAT[b] * r) * math.sin((LON[b] - LON[a]) * r / 2) ** 2)
    return 2 * 6371.0 * math.asin(math.sqrt(h))


D = [[hav(a, b) for b in range(N)] for a in range(N)]
cost = lambda o: sum(D[o[i]][o[(i + 1) % N]] for i in range(N))
order = lambda s: [NAME.index(x) for x in s.split()]
NN = order("Nagpur Bhopal Jaipur Delhi Lucknow Patna Kolkata Bhubaneswar Hyderabad "
           "Bengaluru Chennai Kochi Pune Mumbai Ahmedabad Guwahati")
PRE = order("Nagpur Bhopal Jaipur Delhi Lucknow Patna Kolkata Bhubaneswar Guwahati "
            "Ahmedabad Mumbai Pune Hyderabad Bengaluru Chennai Kochi")
HK = order("Nagpur Hyderabad Chennai Bengaluru Kochi Pune Mumbai Ahmedabad Bhopal "
           "Jaipur Delhi Lucknow Patna Guwahati Kolkata Bhubaneswar")
START = NN[0]


def kruskal():
    """Every edge Kruskal examines, cheapest first: (a, b, km, added, total so far)."""
    par, log, tot, comps = list(range(N)), [], 0.0, N

    def find(x):
        while par[x] != x:
            par[x] = par[par[x]]
            x = par[x]
        return x
    for w, a, b in sorted((D[a][b], a, b) for a in range(N) for b in range(a + 1, N)):
        ra, rb = find(a), find(b)
        if ra != rb:
            par[ra], tot, comps = rb, tot + w, comps - 1
        log.append((a, b, w, ra != rb, tot))
        if comps == 1:
            return log


def two_opt(o):
    """Same loop as tsp_two_opt in src/tsp.c. Returns [(tour, km, (a, b, c, e))]."""
    o, steps, improved = o[:], [(o[:], cost(o), None)], True
    while improved:
        improved = False
        for i in range(N - 1):
            for j in range(i + 2, N):
                if i == 0 and j == N - 1:
                    continue
                a, b, c, e = o[i], o[i + 1], o[j], o[(j + 1) % N]
                if D[a][b] + D[c][e] - D[a][c] - D[b][e] > 1e-9:
                    o[i + 1:j + 1] = o[i + 1:j + 1][::-1]
                    improved = True
                    steps.append((o[:], cost(o), (a, b, c, e)))
    return steps


KR, OPT = kruskal(), two_opt(PRE)
BEST = OPT[-1][0]
assert len(KR) == 19 and round(KR[-1][4], 1) == 5815.8
assert [round(cost(o), 1) for o in (NN, PRE, HK, BEST)] == [9760.3, 9208.6, 7429.8, 7429.8]
assert math.factorial(N - 1) // 2 == 653837184000
assert {frozenset((BEST[i], BEST[(i + 1) % N])) for i in range(N)} == \
       {frozenset((HK[i], HK[(i + 1) % N])) for i in range(N)}      # same cycle

# ---------------------------------------------------------------- layout
SCALE, C21 = 43.0, math.cos(math.radians(21))
P = [np.array([(LON[i] * C21 - 76.70) * SCALE + 1425, (19.27 - LAT[i]) * SCALE + 540])
     for i in range(N)]
LABEL = {"Delhi": (0, -30, "c"), "Mumbai": (-24, 8, "r"), "Kolkata": (26, 9, "l"),
         "Chennai": (26, 9, "l"), "Guwahati": (0, -30, "c"), "Nagpur": (-26, 9, "r")}
X0, KPX, ROWY = 120, 600 / 9760.3, (440, 560, 680, 800)
HEAD_Y = 300

# ---------------------------------------------------------------- timeline (frames)
T_GREEDY, T_TREE, T_FLOOR, T_WALK, T_OPT, T_PROOF, T_END, T_STOP = (
    210, 450, 636, 720, 840, 1050, 1200, 1410)
POP = {i: -8 + 2.2 * k for k, i in enumerate(sorted(range(N), key=lambda i: D[START][i]))}
T_VAN, T_ASK, T_COUNT0, T_COUNT1 = 36, 66, 78, 150
FACT = [math.factorial(k - 1) // 2 for k in range(3, N + 1)]


def legs(o, f0, frames, power=0.6):
    """Arrival frame at each stop of the closed tour o; long legs take longer."""
    w = np.array([D[o[i]][o[(i + 1) % N]] ** power for i in range(N)])
    return f0 + np.concatenate([[0], np.cumsum(w) / w.sum() * frames])


NN_T, PRE_T = legs(NN, 222, 174), legs(PRE, 732, 78)
KR_T = []                                   # (start frame, duration) per examined edge
_f = 462
for a, b, w, add, tot in KR:
    d = 8 if add else 10
    KR_T.append((_f, d))
    _f += d
T_TREE_DONE = _f + 4
OPT_T = [T_OPT + 12 + 36 * k for k in range(len(OPT) - 1)]
HK_T, LAP_T = (1056, 1110), (1214, 1322)

HEADS = [(T_GREEDY, "Greedy: nearest hub next."),
         (T_TREE, "Kruskal: cheapest links first."),
         (T_FLOOR, "No round trip can be shorter."),
         (T_WALK, "Walk the tree: one round trip."),
         (T_OPT, "2-opt: undo the crossings."),
         (T_PROOF, "7,430 km: the exact optimum.")]

# ---------------------------------------------------------------- drawing helpers
clamp = lambda x, a=0.0, b=1.0: max(a, min(b, x))
ramp = lambda f, a, b: clamp((f - a) / (b - a))
out3 = lambda t: 1 - (1 - clamp(t)) ** 3
smooth = lambda t: (lambda u: u * u * (3 - 2 * u))(clamp(t))
lerp = lambda a, b, t: a + (b - a) * t
col = lambda rgb, a=1.0: skia.Color((rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, int(255 * clamp(a)))
fill = lambda rgb, a=1.0: skia.Paint(AntiAlias=True, Color=col(rgb, a))
stroke = lambda rgb, w, a=1.0: skia.Paint(AntiAlias=True, Color=col(rgb, a), StrokeWidth=w,
                                          Style=skia.Paint.kStroke_Style,
                                          StrokeCap=skia.Paint.kRound_Cap)
_TF = skia.Typeface.MakeFromFile(str(HERE / "fonts/Overpass[wght].ttf"))
_VP = skia.FontArguments.VariationPosition
_fonts = {}


def font(size, wght):
    if (size, wght) not in _fonts:
        pos = _VP(_VP.Coordinates([_VP.Coordinate(0x77676874, wght)]))       # 'wght'
        f = skia.Font(_TF.makeClone(skia.FontArguments().setVariationDesignPosition(pos)), size)
        f.setSubpixel(True)
        f.setHinting(skia.FontHinting.kNone)
        _fonts[size, wght] = f
    return _fonts[size, wght]


def halo_paint(a):
    p = stroke(BG, 7, a)
    p.setStrokeJoin(skia.Paint.kRound_Join)
    return p


def text(c, s, x, y, size, wght, rgb, a=1.0, align="l", halo=False, tab=False):
    """Draw s with its baseline at y. tab=True gives every digit the same width."""
    if a <= 0:
        return 0
    f = font(size, wght)
    if tab:
        dw = f.measureText("0")
        adv = [dw if ch.isdigit() else f.measureText(ch) for ch in s]
        width = sum(adv)
        x -= {"l": 0, "c": width / 2, "r": width}[align]
        for paint in ([halo_paint(a)] if halo else []) + [fill(rgb, a)]:
            cx = x
            for ch, w in zip(s, adv):
                c.drawString(ch, cx + (w - f.measureText(ch)) / 2, y, f, paint)
                cx += w
        return width
    width = f.measureText(s)
    x -= {"l": 0, "c": width / 2, "r": width}[align]
    if halo:
        c.drawString(s, x, y, f, halo_paint(a))
    c.drawString(s, x, y, f, fill(rgb, a))
    return width


def seg(c, p, q, rgb, w, a=1.0, t0=0.0, t1=1.0):
    if a > 0 and t1 > t0:
        u, v = p + (q - p) * t0, p + (q - p) * t1
        c.drawLine(u[0], u[1], v[0], v[1], stroke(rgb, w, a))


def tour(c, o, rgb, w, a=1.0, upto=N, skip=()):
    """Closed tour o; upto = legs drawn so far (may be fractional)."""
    for i in range(N):
        e = (o[i], o[(i + 1) % N])
        if i < upto and frozenset(e) not in skip:
            seg(c, P[e[0]], P[e[1]], rgb, w, a, 0, clamp(upto - i))


def along(o, arr, f):
    """Van position, legs done (fractional) and km driven at frame f."""
    k = int(np.searchsorted(arr, f, side="right")) - 1
    if k < 0:
        return P[o[0]], 0.0, 0.0
    if k >= N:
        return P[o[0]], float(N), cost(o)
    u = smooth((f - arr[k]) / (arr[k + 1] - arr[k]))
    a, b = o[k], o[(k + 1) % N]
    return lerp(P[a], P[b], u), k + u, sum(D[o[i]][o[i + 1]] for i in range(k)) + u * D[a][b]


LEN = np.array([np.linalg.norm(P[BEST[(i + 1) % N]] - P[BEST[i]]) for i in range(N)])
CUM = np.concatenate([[0], np.cumsum(LEN)])                 # pixels along the best tour


def stretch(c, s0, s1, rgb, w, a=1.0):
    """The part of the best tour between s0 and s1 pixels from its start."""
    for i in range(N):
        seg(c, P[BEST[i]], P[BEST[(i + 1) % N]], rgb, w, a,
            clamp((s0 - CUM[i]) / LEN[i]), clamp((s1 - CUM[i]) / LEN[i]))


def crossings(o):
    pts = []
    for i in range(N):
        for j in range(i + 2, N):
            if i == 0 and j == N - 1:
                continue
            p, r = P[o[i]], P[o[i + 1]] - P[o[i]]
            q, s = P[o[j]], P[o[(j + 1) % N]] - P[o[j]]
            den = r[0] * s[1] - r[1] * s[0]
            if abs(den) > 1e-9:
                t = ((q - p)[0] * s[1] - (q - p)[1] * s[0]) / den
                u = ((q - p)[0] * r[1] - (q - p)[1] * r[0]) / den
                if 0.02 < t < 0.98 and 0.02 < u < 0.98:
                    pts.append(p + t * r)
    return pts


def rings(c, pts, f, f0):
    for k, p in enumerate(pts):
        s = out3(ramp(f, f0 + 3 * k, f0 + 3 * k + 10))
        if s > 0:
            c.drawCircle(p[0], p[1], 17 * s, stroke(INK, 7, s))
            c.drawCircle(p[0], p[1], 17 * s, stroke(YEL, 4, s))


def milestone(c, x, y, s=1.0, a=1.0):
    """Indian road milestone: white stone, yellow cap, ink edge. (x, y) is its centre."""
    if s <= 0:
        return
    w, h = 22 * s, 28 * s
    stone = skia.Path()
    stone.addRoundRect(skia.Rect.MakeXYWH(x - w / 2, y - h / 2, w, h), [w / 2] * 4 + [3 * s] * 4)
    c.save()
    c.clipPath(stone, doAntiAlias=True)
    c.drawPaint(fill(WHITE, a))
    c.drawRect(skia.Rect.MakeXYWH(x - w, y - h / 2, 2 * w, h * 0.46), fill(YEL, a))
    c.restore()
    p = stroke(INK, 2.6 * s, a)
    c.drawPath(stone, p)


def van(c, p, s=1.0):
    c.drawCircle(p[0], p[1], 15 * s, fill(INK))
    c.drawCircle(p[0], p[1], 11 * s, fill(YEL))


# ---------------------------------------------------------------- the film
def draw(c, f):
    c.clear(col(BG))
    # graticule: every 5 degrees, no borders
    for lon in range(70, 95, 5):
        x = (lon * C21 - 76.70) * SCALE + 1425
        c.drawLine(x, 70, x, 1010, stroke(INK, 1.5, 0.07))
        text(c, f"{lon}°E", x, 1040, 18, 500, MUT, 0.8, "c")
    for lat in range(10, 35, 5):
        y = (19.27 - lat) * SCALE + 540
        c.drawLine(1000, y, 1850, y, stroke(INK, 1.5, 0.07))
        text(c, f"{lat}°N", 1900, y + 6, 18, 500, MUT, 0.8, "r")

    pulse = {}                                    # hub -> frame of its latest accent

    # A. candidates: random round trips, one every 6 frames
    if 72 <= f < 180:
        k = min(int((f - 72) // 6), 15)
        o = list(range(N))
        random.Random(k * 7 + 1).shuffle(o)
        tour(c, o, BLU, 2.5, 0.55 * (1 - 0.6 * ((f - 72) % 6) / 6) * (1 - ramp(f, 168, 180)))

    # C. Kruskal: the complete graph, then the tree, cheapest edge first
    web = ramp(f, T_TREE - 6, T_TREE + 8) * (1 - ramp(f, T_TREE_DONE, T_TREE_DONE + 14))
    if web > 0:
        for a in range(N):
            for b in range(a + 1, N):
                seg(c, P[a], P[b], BLU, 1.5, 0.13 * web)
    tree_a = 1 - 0.62 * ramp(f, T_WALK - 6, T_WALK + 10) - 0.38 * ramp(f, T_OPT - 8, T_OPT + 8)
    tree_km = 0.0
    if T_TREE <= f and tree_a > 0:
        for (a, b, w, add, tot), (f0, d) in zip(KR, KR_T):
            if f < f0:
                break
            g, mid = out3(ramp(f, f0, f0 + 5)), (P[a] + P[b]) / 2
            if add:                               # two ends reach out and join
                glow = 1 - ramp(f, f0 + 4, f0 + 16)
                for e in (a, b):
                    seg(c, P[e], mid, YEL, 16, glow * tree_a, 0, g)
                    seg(c, P[e], mid, GRN, lerp(7, 4.5, 1 - tree_a if tree_a < 1 else 0), tree_a, 0, g)
                    pulse[e] = f0
                tree_km = tot - w * (1 - g)
            elif f < f0 + d:                      # it would close a loop: rejected
                fade = 1 - ramp(f, f0 + d - 4, f0 + d)
                seg(c, P[a], P[b], BLU, 4, 0.9 * fade)
                for sx in (-1, 1):
                    c.drawLine(mid[0] - 9, mid[1] - 9 * sx, mid[0] + 9, mid[1] + 9 * sx,
                               stroke(INK, 3.5, fade * ramp(f, f0 + 2, f0 + 4)))

    # B, D, E, F, G. the courier tour
    vp, row1_km, row3_km, row4_km = P[START], 0.0, 0.0, 0.0
    if T_GREEDY <= f < T_TREE + 12:
        vp, done, row1_km = along(NN, NN_T, f)
        tour(c, NN, RED, 6, 1 - ramp(f, T_TREE - 10, T_TREE + 6), done)
        if f < T_TREE - 10:
            rings(c, crossings(NN), f, NN_T[-1] + 4)
        pulse.update({NN[k % N]: NN_T[k] for k in range(N + 1) if NN_T[k] <= f})
    row1_km = cost(NN) if f >= T_TREE else row1_km
    if T_WALK <= f < OPT_T[0]:
        vp, done, row3_km = along(PRE, PRE_T, f)
        tour(c, PRE, RED, 6, 1, done)
        rings(c, crossings(PRE), f, PRE_T[-1] + 4)
        pulse.update({PRE[k % N]: PRE_T[k] for k in range(N + 1) if PRE_T[k] <= f})
    elif f >= OPT_T[0]:
        k = min(int((f - OPT_T[0]) // 36), len(OPT_T) - 1)
        u = f - OPT_T[k]
        (o0, km0, _), (o1, km1, (a, b, cc, e)) = OPT[k], OPT[k + 1]
        hi, m = ramp(u, 0, 7), smooth(ramp(u, 8, 24))
        row3_km = lerp(km0, km1, out3(ramp(u, 10, 26)))
        thick = lerp(6, 9, ramp(f, T_PROOF, T_PROOF + 12))
        if u < 36:                                # one 2-opt move: two links swing over
            glow = hi * (1 - ramp(u, 24, 36))
            ends = [(P[a], lerp(P[b], P[cc], m)), (P[e], lerp(P[cc], P[b], m))]
            for p, q in ends:
                seg(c, p, q, YEL, 18, glow)
            tour(c, o0, RED, 6, skip={frozenset((a, b)), frozenset((cc, e))})
            for p, q in ends:
                seg(c, p, q, RED, 6)
            rings(c, crossings(o0 if u < 8 else o1), f, -99)
            pulse.update({x: OPT_T[k] + 22 for x in (a, b, cc, e) if u >= 22})
        else:
            if HK_T[1] <= f < HK_T[1] + 70:       # a light runs once round the proven route
                head = lerp(-0.1, 1.3, smooth(ramp(f, HK_T[1], HK_T[1] + 70))) * CUM[-1]
                stretch(c, head - 0.3 * CUM[-1], head, YEL, 24)
            tour(c, o1, RED, thick)
        if f >= HK_T[0]:                          # Held-Karp's own order, traced on top
            n_done = N * smooth(ramp(f, *HK_T))
            k = min(int(n_done), N - 1)
            row4_km = sum(D[HK[i]][HK[i + 1]] for i in range(k)) + (n_done - k) * D[HK[k]][HK[(k + 1) % N]]
            p = stroke(WHITE, 2.2)
            p.setPathEffect(skia.DashPathEffect.Make([9, 8], 0))
            for i in range(N):
                if i < n_done:
                    q = lerp(P[HK[i]], P[HK[(i + 1) % N]], clamp(n_done - i))
                    c.drawLine(P[HK[i]][0], P[HK[i]][1], q[0], q[1], p)
        if f >= LAP_T[0]:                         # closing lap, constant road speed
            s = smooth(ramp(f, *LAP_T)) * CUM[-1]
            i = min(int(np.searchsorted(CUM, s, side="right")) - 1, N - 1)
            vp = lerp(P[BEST[i]], P[BEST[(i + 1) % N]], (s - CUM[i]) / LEN[i])

    # hubs, labels, van
    for i in range(N):
        s = out3(ramp(f, POP[i], POP[i] + 9))
        s *= 1 + 0.35 * (1 - ramp(f, POP[i] + 6, POP[i] + 14)) * ramp(f, POP[i], POP[i] + 6)
        if i in pulse:
            s *= 1 + 0.32 * (1 - out3(ramp(f, pulse[i], pulse[i] + 12)))
        milestone(c, P[i][0], P[i][1], s)
        if NAME[i] in LABEL:
            dx, dy, al = LABEL[NAME[i]]
            text(c, NAME[i], P[i][0] + dx, P[i][1] + dy, 25, 600, INK,
                 ramp(f, POP[i] + 4, POP[i] + 12), al, halo=True)
    if f >= T_VAN:
        for t0 in (T_VAN, T_WALK - 14, LAP_T[0] - 12):     # a ring before each departure
            r = ramp(f, t0, t0 + 22)
            if 0 < r < 1:
                c.drawCircle(P[START][0], P[START][1], 16 + 44 * out3(r), stroke(YEL, 5, 1 - r))
        van(c, vp, lerp(2.4, 1, out3(ramp(f, T_VAN, T_VAN + 9))))

    # left column
    if f < T_GREEDY:                              # the question and the size of the search
        a = 1 - ramp(f, T_GREEDY - 10, T_GREEDY - 2)
        for t0, s, x in ((6, "16 hubs.", X0), (T_VAN, "One van.", X0 + font(78, 600).measureText("16 hubs. ")),
                         (T_ASK, "Which order?", X0)):
            y = (486 if t0 == T_ASK else 394) + 16 * (1 - out3(ramp(f, t0, t0 + 10)))
            text(c, s, x, y, 78, 600, INK, a * ramp(f, t0, t0 + 5))
        if f >= T_COUNT0:
            v = FACT[min(int((f - T_COUNT0) / (T_COUNT1 - T_COUNT0) * (len(FACT) - 1)), len(FACT) - 1)]
            text(c, f"{v:,}", X0 - 4, 664, 88, 700, BLU, a, tab=True)
            text(c, "possible round trips", X0, 718, 34, 500, INK, a * ramp(f, T_COUNT0, T_COUNT0 + 8))
            text(c, "= 15! ÷ 2", X0 + 372, 718, 34, 500, MUT, a * ramp(f, T_COUNT1, T_COUNT1 + 8))
    elif f < T_END:
        gone = out3(ramp(f, T_END - 9, T_END))    # the chart folds back into its origin
        t0, s = [h for h in HEADS if h[0] <= f][-1]
        text(c, s, X0, HEAD_Y + 14 * (1 - out3(ramp(f, t0, t0 + 10))), 64, 600, INK,
             ramp(f, t0, t0 + 5) * (1 - gone))
        proof = ramp(f, HK_T[1], HK_T[1] + 8)
        for y, t0, label, km, rgb, live in (
                (ROWY[0], T_GREEDY, "Nearest neighbour", row1_km, RED, f < NN_T[-1]),
                (ROWY[1], T_TREE, "Minimum spanning tree", tree_km if f < T_TREE_DONE else KR[-1][4],
                 GRN, f < T_TREE_DONE),
                (ROWY[2], T_WALK, "Tree walk + 2-opt" if f >= T_OPT else "Tree walk", row3_km, RED,
                 f < OPT_T[-1] + 26),
                (ROWY[3], T_PROOF, "Held-Karp DP, exact", row4_km, INK,
                 f < HK_T[1])):
            if f < t0:
                continue
            a = ramp(f, t0, t0 + 6) * (1 - gone)
            dim = 1 if (live or y >= ROWY[1]) else lerp(1, 0.38, ramp(f, T_TREE - 10, T_TREE + 6))
            w = km * KPX * (1 - gone)
            text(c, label, X0, y - 24, 32, 500, MUT, a, halo=True)
            c.drawRoundRect(skia.Rect.MakeXYWH(X0, y, max(w, 1), 22), 3, 3, fill(rgb, a * dim))
            chip = proof if y >= ROWY[2] else 0   # the two equal lengths get a milestone plate
            if chip > 0:
                tw = text(c, f"{round(km):,} km", 0, -99, 50, 700, INK, 1, tab=True)
                c.drawRoundRect(skia.Rect.MakeXYWH(X0 + w + 10, y - 16, tw + 20, 54), 6, 6,
                                fill(YEL, chip * (1 - gone)))
            if live:
                c.drawRoundRect(skia.Rect.MakeXYWH(X0 + w - 4, y - 7, 9, 36), 2, 2, fill(INK, a))
                c.drawRoundRect(skia.Rect.MakeXYWH(X0 + w - 2, y - 5, 5, 32), 1, 1, fill(YEL, a))
            text(c, f"{round(km):,} km", X0 + w + 20, y + 29, 50, 700, INK,
                 a * (dim if dim == 1 else dim + 0.25), tab=True, halo=chip == 0)
        if f >= T_FLOOR:                          # the tree length is a floor under every tour
            x, g = X0 + KR[-1][4] * KPX, smooth(ramp(f, T_FLOOR, T_FLOOR + 30))
            p = stroke(GRN, 3, 1 - gone)
            p.setPathEffect(skia.DashPathEffect.Make([2, 9], 0))
            c.drawLine(x, ROWY[1] + 30, x, lerp(ROWY[1] + 30, ROWY[3] + 46, g), p)
            c.drawLine(x, ROWY[1] - 8, x, lerp(ROWY[1] - 8, ROWY[0] - 8, g), p)
            text(c, "lower bound", x, ROWY[3] + 82, 30, 600, GRN, ramp(f, T_FLOOR + 24, T_FLOOR + 34) * (1 - gone), "c")
    else:                                         # the mark
        g = out3(ramp(f, T_END, T_END + 12))
        milestone(c, X0 + 40, 500, 3.7 * g)
        text(c, "LastMile", X0 + 110 + 24 * (1 - g), 552, 168, 700, INK, ramp(f, T_END + 1, T_END + 8))
        g = ramp(f, T_END + 24, T_END + 34)
        text(c, "Graphs, trees and the travelling salesman.", X0, 648 + 10 * (1 - out3(g)), 40, 500,
             INK, g)


def render(path, start=0, stop=T_STOP):
    buf = np.zeros((H, W, 4), np.uint8)
    surface = skia.Surface(buf)                   # RGBA, shares memory with buf
    vf = ("scale=in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1,"
          "setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709")
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}",
         "-r", str(FPS), "-i", "-", "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", "15",
         "-threads", "4", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
         "-color_range", "tv", "-movflags", "+faststart", str(path)], stdin=subprocess.PIPE)
    with surface as c:
        for f in range(start, stop):
            draw(c, f)
            surface.flushAndSubmit()
            ff.stdin.write(buf.tobytes())
    ff.stdin.close()
    assert ff.wait() == 0


if __name__ == "__main__":
    for size, s in [(64, h[1]) for h in HEADS] + [(40, "Graphs, trees and the travelling salesman.")]:
        assert font(size, 600).measureText(s) <= 860, s       # the left column is 860 px wide
    if sys.argv[1] == "--still":
        buf = np.zeros((H, W, 4), np.uint8)
        with skia.Surface(buf) as c:
            draw(c, int(sys.argv[2]))
        skia.Image.fromarray(buf).save(sys.argv[3], skia.kPNG)
    else:
        render(sys.argv[1])
