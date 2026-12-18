# LastMile

**Courier route optimisation with graphs, spanning trees and the travelling salesman problem.**
A Data Structures and Algorithms course project in C, with a web visualiser, a paper and slides.
By Aritra Ghosh, Kaustab Ray Pradhan, Biswarup Bhattacharjee and **[Trideep Sasmal](https://trideep.vercel.app)**,
B.Tech Information Technology, Maulana Abul Kalam Azad University of Technology, West Bengal.

[![The LastMile film: 16 hubs, one van, which order?](media/lastmile-film.gif)](media/lastmile-film.mp4)

| | |
| --- | --- |
| **Try it** | [Web visualiser](https://insightlegion.github.io/lastmile/) |
| **Read it** | [Paper (Markdown)](paper/PAPER.md) · [Paper (PDF)](paper/LastMile-paper.pdf) · [Guided reader](https://insightlegion.github.io/lastmile/folio/folio.html) |
| **Present it** | [Slides (PowerPoint)](slides/LastMile.pptx) · [Slides (PDF)](slides/LastMile.pdf) |
| **Watch it** | [Film, 1080p with sound](media/lastmile-film.mp4) |

## The problem

A courier van must visit each delivery point one time and return to the depot. Which order is the shortest?
For 16 points there are 653,837,184,000 different round trips.

LastMile models the points as a weighted graph and answers two questions:

1. **What is the cheapest network that connects all points?** This is the minimum spanning tree. Prim's and Kruskal's algorithms find it.
2. **What is the shortest round trip?** This is the travelling salesman problem. Five solvers attack it: brute force, Held-Karp dynamic programming, nearest neighbour, a walk around the spanning tree, and 2-opt.

A tree is not a route, but it helps: each route is longer than the tree, and a walk around the tree gives a route that is at most two times the best one.

## Result on 16 courier hubs in India

| Method | Length (km) | Above optimum |
| --- | ---: | ---: |
| Minimum spanning tree (lower bound, not a route) | 5,816 | |
| Held-Karp (exact) | 7,430 | 0.0% |
| Nearest neighbour | 9,760 | +31.4% |
| Nearest neighbour, then 2-opt | 7,636 | +2.8% |
| Spanning tree walk | 9,209 | +23.9% |
| Spanning tree walk, then 2-opt | 7,430 | 0.0% |

Distances are great-circle distances between city centres, not road distances.

![The visualiser replays Kruskal's algorithm step by step](media/ui-kruskal.png)

## Topics from the course

| Topic | Where |
| --- | --- |
| Dynamic memory allocation (`malloc`, `calloc`, `realloc`, `free`) | [src/mem.c](src/mem.c), [src/graph.c](src/graph.c) |
| Linked list (adjacency list) | [src/graph.c](src/graph.c) |
| Dynamic array with capacity doubling | [src/graph.c](src/graph.c), [src/heap.c](src/heap.c) |
| Binary heap (priority queue) | [src/heap.c](src/heap.c) |
| Disjoint set union (union-find) | [src/dsu.c](src/dsu.c) |
| Greedy algorithms: Prim, Kruskal | [src/mst.c](src/mst.c) |
| Recursion and backtracking: brute-force TSP | [src/tsp.c](src/tsp.c) |
| Dynamic programming with bitmasks: Held-Karp | [src/tsp.c](src/tsp.c) |
| Depth-first traversal with an explicit stack | [src/tsp.c](src/tsp.c) |
| Approximation and local search: tree walk, 2-opt | [src/tsp.c](src/tsp.c) |
| Complexity analysis and measurement | [paper/PAPER.md](paper/PAPER.md), [results/bench.csv](results/bench.csv) |

## Run it

You need `gcc` and `make`. The tests also need Node.js 18 or later.

```sh
make            # build ./lastmile
make demo       # report for the 16 hubs, depot Nagpur
make test       # property tests with sanitizers, then C against JavaScript
make bench      # benchmark table, written to results/bench.csv
```

```text
$ ./lastmile data/india_hubs.txt --start Nagpur
LastMile report: 16 delivery points, 120 edges

1. Minimum spanning tree (cheapest network that connects all points)
  Prim     total     5815.8        120 heap pushes
  Kruskal  total     5815.8         19 edges examined
  ...
2. Courier tour (visit every point once, return to Nagpur)
  method                     length   vs best
  Held-Karp (exact)          7429.8
  Nearest neighbour          9760.3    +31.4%
    + 2-opt                  7636.2     +2.8%
  MST preorder walk          9208.6    +23.9%
    + 2-opt                  7429.8     +0.0%
  ...
3. Dynamic memory
  blocks allocated 310, blocks freed 310, bytes still in use 0
  peak heap use 4.23 MB
```

Other inputs:

```sh
./lastmile --random 12 --seed 7      # 12 random points
./lastmile my_points.txt             # your file; format in data/india_hubs.txt
```

To open the visualiser on your computer:

```sh
python3 -m http.server --directory docs 8000     # then open http://localhost:8000
```

## Repository map

```text
src/        C core: graph, heap, union-find, Prim, Kruskal, TSP solvers, memory tracker
tests/      property tests (C) and the C-against-JavaScript check
data/       sample input: 16 hubs
results/    benchmark output
docs/       web visualiser (GitHub Pages) and the guided reader
paper/      the paper, its PDF and its figures
slides/     the slide deck
film/       source of the film
media/      film, screenshots, banner
scripts/    chart generator for the paper
```

## The optimal route, in characters

<p align="center"><img src="media/route-ascii.jpg" width="520" alt="The optimal 7,430 km route through the 16 hubs, drawn with ASCII characters"></p>

## Contributors

| Name | Roll | Reg |
| --- | --- | --- |
| Aritra Ghosh | 10000225042 | 251000110814 |
| Kaustab Ray Pradhan | 10000225020 | 251000110792 |
| Biswarup Bhattacharjee | 10000225026 | 251000110798 |
| **<mark>[Trideep Sasmal](https://trideep.vercel.app)</mark>** | **10000225057** | **251000110845** |

## Credits

- Typeface in the visualiser and the film: Overpass (SIL Open Font License).
- Film made with the Cinetic Studio skill. The music and sound are synthesized by the code in `film/`.
- ASCII picture made with the Devault ASCII art generator.
- Guided reader made with the Folio skills. It bundles KaTeX and IBM Plex Mono under their own licences.
- References for the algorithms are in the [paper](paper/PAPER.md#references).
