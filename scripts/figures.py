#!/usr/bin/env python3
"""Draw the paper's charts from results/bench.csv as plain SVG (no libraries).
Run from the repo root: python3 scripts/figures.py"""
import csv, math

INK, MUTED, GRID = "#10202B", "#55626B", "#D5DCE0"
RED, GREEN, BLUE = "#D7263D", "#0B6B4A", "#2F6FDE"
W, H, L, R, T, B = 760, 430, 70, 190, 60, 56   # canvas and margins

rows = list(csv.DictReader(open("results/bench.csv")))
num = lambda r, k: float(r[k]) if r[k] else None


def chart(path, title, subtitle, xs, series, ylabel, yticks, log=False, yfmt=str):
    """series: list of (label, colour, dash, [y or None per x])."""
    x0, x1 = min(xs), max(xs)
    f = (lambda v: math.log10(v)) if log else (lambda v: v)
    y0, y1 = f(yticks[0]), f(yticks[-1])
    px = lambda x: L + (x - x0) / (x1 - x0) * (W - L - R)
    py = lambda y: H - B - (f(y) - y0) / (y1 - y0) * (H - T - B)
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="Arial, Helvetica, sans-serif" role="img" aria-label="{title}">',
         f'<rect width="{W}" height="{H}" fill="#fff"/>',
         f'<text x="{L}" y="26" font-size="17" font-weight="700" fill="{INK}">{title}</text>',
         f'<text x="{L}" y="45" font-size="13" fill="{MUTED}">{subtitle}</text>']
    for t in yticks:
        o.append(f'<line x1="{L}" x2="{W - R}" y1="{py(t):.1f}" y2="{py(t):.1f}" stroke="{GRID}"/>')
        o.append(f'<text x="{L - 8}" y="{py(t) + 4:.1f}" font-size="12" text-anchor="end" fill="{MUTED}">{yfmt(t)}</text>')
    for x in xs:
        o.append(f'<text x="{px(x):.1f}" y="{H - B + 18}" font-size="12" text-anchor="middle" fill="{MUTED}">{x}</text>')
    o.append(f'<text x="{(L + W - R) / 2}" y="{H - 12}" font-size="13" text-anchor="middle" fill="{INK}">Number of stops (n)</text>')
    o.append(f'<text transform="translate(18 {(T + H - B) / 2}) rotate(-90)" font-size="13" text-anchor="middle" fill="{INK}">{ylabel}</text>')
    ends = []
    for label, colour, dash, ys in series:
        pts = [(px(x), py(y)) for x, y in zip(xs, ys) if y is not None]
        d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts)
        o.append(f'<path d="{d}" fill="none" stroke="{colour}" stroke-width="2.5" stroke-dasharray="{dash}" stroke-linejoin="round"/>')
        o += [f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3" fill="{colour}"/>' for x, y in pts]
        ends.append([pts[-1][1], pts[-1][0], label, colour])
    ends.sort()                                 # direct labels, pushed apart if they collide
    for i in range(1, len(ends)):
        ends[i][0] = max(ends[i][0], ends[i - 1][0] + 16)
    for y, x, label, colour in ends:
        o.append(f'<text x="{x + 10:.1f}" y="{y + 4:.1f}" font-size="13" font-weight="700" fill="{colour}">{label}</text>')
    o.append("</svg>")
    open(path, "w").write("\n".join(o) + "\n")


small = [r for r in rows if r["ratio_base"] == "optimal"]
xs = [int(r["n"]) for r in small]
chart("paper/figures/tour-quality.svg",
      "2-opt brings both heuristics close to the optimal tour",
      "Mean tour length divided by the optimal length (Held-Karp). Random points, 10 to 30 instances per n.",
      xs,
      [("Tree walk", GREEN, "", [num(r, "mst_ratio") for r in small]),
       ("Nearest neighbour", RED, "", [num(r, "nn_ratio") for r in small]),
       ("Tree walk + 2-opt", GREEN, "6 4", [num(r, "mst2opt_ratio") for r in small]),
       ("Nearest neighbour + 2-opt", RED, "6 4", [num(r, "nn2opt_ratio") for r in small])],
      "Tour length / optimal", [1.00, 1.05, 1.10, 1.15, 1.20, 1.25], yfmt=lambda t: f"{t:.2f}")

chart("paper/figures/exact-time.svg",
      "Brute force stops at 11 stops; Held-Karp reaches 20",
      "Mean run time in milliseconds, log scale. Each grid line is 10 times the one below.",
      xs,
      [("Brute force, O(n!)", RED, "", [num(r, "brute_ms") for r in small]),
       ("Held-Karp, O(2^n n^2)", BLUE, "", [num(r, "heldkarp_ms") for r in small])],
      "Run time (ms)", [0.001, 0.01, 0.1, 1, 10, 100, 1000], log=True, yfmt=lambda t: f"{t:g}")

chart("paper/figures/exact-memory.svg",
      "The Held-Karp table doubles with each stop",
      "Peak heap use of the exact solver in MB, log scale, measured by the allocation tracker.",
      xs,
      [("Held-Karp table", BLUE, "", [num(r, "heldkarp_peak_mb") for r in small])],
      "Peak heap use (MB)", [0.001, 0.01, 0.1, 1, 10, 100], log=True, yfmt=lambda t: f"{t:g}")
print("wrote 3 figures to paper/figures/")
