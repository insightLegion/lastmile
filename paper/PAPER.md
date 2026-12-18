# LastMile: Courier Route Optimisation with Spanning Trees and the Travelling Salesman Problem

**Course project, Data Structures and Algorithms (B.Tech Information Technology)**

| Author | Roll number | Registration number |
| --- | --- | --- |
| Aritra Ghosh | 10000225042 | 251000110814 |
| Kaustab Ray Pradhan | 10000225020 | 251000110792 |
| Biswarup Bhattacharjee | 10000225026 | 251000110798 |
| **<mark>[Trideep Sasmal](https://trideep.vercel.app)</mark>** | **10000225057** | **251000110845** |

Department of Information Technology, B.Tech\
Maulana Abul Kalam Azad University of Technology, West Bengal

---

## Abstract

A courier van must visit each delivery point one time and then return to the depot. The order of the visits decides the cost of the trip. This paper explains the problem from the basics and builds a full solution. We model the delivery points as a weighted graph. We store the graph in memory that the program allocates at run time. We then study two families of algorithms. Prim's and Kruskal's algorithms find the minimum spanning tree (MST), which is the cheapest network that connects all points. Five solvers attack the travelling salesman problem (TSP), which is the true route problem: brute force, Held-Karp dynamic programming, nearest neighbour, an MST-based walk, and 2-opt local search. We implement all of them in about 750 lines of C and in a web visualiser. On 16 Indian courier hubs, the nearest neighbour route is 31.4% longer than the optimal route of 7,430 km. The MST walk followed by 2-opt finds the optimal route. On random instances with up to 20 points, 2-opt keeps both heuristics within 4% of the optimum. The exact solver needs 85.5 MB of memory at 20 points, and its memory doubles with each new point.

**Keywords:** graph, dynamic memory allocation, minimum spanning tree, Prim, Kruskal, travelling salesman problem, Held-Karp, 2-opt, approximation algorithm.

---

## Contents

1. [Introduction](#1-introduction)
2. [Background](#2-background)
3. [Minimum spanning trees](#3-minimum-spanning-trees)
4. [The travelling salesman problem](#4-the-travelling-salesman-problem)
5. [Design and implementation](#5-design-and-implementation)
6. [Experiments](#6-experiments)
7. [Discussion](#7-discussion)
8. [Limits and future work](#8-limits-and-future-work)
9. [Conclusion](#9-conclusion)
10. [References](#references)

---

## 1. Introduction

### 1.1 The problem

A courier company receives parcels for many addresses. One van leaves the depot, visits each address, and returns. Fuel, time and driver pay all increase with the distance. The company wants the shortest round trip.

The number of possible round trips is very large. With $n$ points, the van can visit the other $n-1$ points in $(n-1)!$ orders. Each round trip appears two times in that count, one time in each direction. Thus the number of different round trips is

$$\frac{(n-1)!}{2}$$

For $n = 16$ this is 653,837,184,000. A computer cannot examine each trip when $n$ becomes large. We need better algorithms.

### 1.2 Two different questions

Students frequently mix two questions. This paper keeps them apart.

| Question | Name | Answer is | Algorithms in this paper |
| --- | --- | --- | --- |
| What is the cheapest set of roads that connects all points? | Minimum spanning tree | A tree with $n-1$ edges | Prim, Kruskal |
| What is the shortest round trip through all points? | Travelling salesman problem | A cycle with $n$ edges | Brute force, Held-Karp, nearest neighbour, MST walk, 2-opt |

A tree connects all points, but a van cannot drive a tree as a round trip. A tree has dead ends. The route problem is the travelling salesman problem. The tree is still useful: it gives a lower bound for the route and a method to build a good route. Section 4 proves both facts.

### 1.3 Contributions

This project gives:

- a C library that stores a weighted graph in dynamically allocated memory and reports each byte that it uses;
- implementations of Prim's and Kruskal's algorithms with a binary heap and a union-find structure;
- two exact and three heuristic solvers for the travelling salesman problem;
- a test program that checks the theory (for example, that Prim and Kruskal give the same total) on 240 random instances;
- measurements of route quality, run time and memory;
- a web page that replays each algorithm step by step.

---

## 2. Background

### 2.1 Graphs

A **graph** $G = (V, E)$ has a set of **vertices** $V$ and a set of **edges** $E$. An edge joins two vertices. In this project a vertex is a delivery point and an edge is a road between two points.

- The graph is **undirected**: a road from $u$ to $v$ is also a road from $v$ to $u$.
- The graph is **weighted**: each edge $(u, v)$ has a weight $w(u, v)$, the distance in kilometres.
- The graph is **complete**: each pair of points has an edge. A complete graph with $n$ vertices has $n(n-1)/2$ edges.

We write $n = |V|$ for the number of vertices and $m = |E|$ for the number of edges.

A **path** is a sequence of edges that joins two vertices. A graph is **connected** if a path exists between each pair of vertices. A **cycle** is a path that returns to its first vertex. A **tree** is a connected graph with no cycle. A tree with $n$ vertices has exactly $n-1$ edges.

### 2.2 How to store a graph

Two representations are common.

| | Adjacency matrix | Adjacency list |
| --- | --- | --- |
| Structure | $n \times n$ table of weights | One linked list of neighbours for each vertex |
| Memory | $O(n^2)$ | $O(n + m)$ |
| Is there an edge $(u, v)$? | $O(1)$ | $O(\text{degree of } u)$ |
| Visit all neighbours of $u$ | $O(n)$ | $O(\text{degree of } u)$ |
| Good for | Dense graphs, fast weight lookup | Sparse graphs, graph traversal |

LastMile uses both. The MST algorithms use the adjacency list and an edge array. The TSP solvers use a distance matrix, because they look up the weight of a pair of vertices many times.

### 2.3 Dynamic memory allocation

A C program has two main areas of memory for its data.

- The **stack** holds local variables. The compiler must know their size. The memory disappears when the function returns.
- The **heap** holds blocks that the program requests while it runs. A block stays until the program releases it.

The number of delivery points is not known when we compile the program. The user supplies it in a file. Thus the program must request memory at run time. This is **dynamic memory allocation**. The C standard library gives four functions [10]:

| Function | Purpose |
| --- | --- |
| `malloc(size)` | Request a block of `size` bytes. The contents are not initialised. |
| `calloc(count, size)` | Request `count * size` bytes, all set to zero. |
| `realloc(ptr, size)` | Change the size of a block. The block can move. |
| `free(ptr)` | Release a block. |

The programmer is responsible for each block. Three errors are common:

- **Memory leak:** the program does not release a block. The memory is lost until the program stops.
- **Dangling pointer:** the program uses a block after `free`.
- **Double free:** the program releases the same block two times.

Section 5.3 shows how LastMile prevents and detects these errors.

### 2.4 Three supporting data structures

**Linked list.** Each node holds data and a pointer to the next node. An insertion at the head costs $O(1)$. Each node is one `malloc`. The adjacency lists are linked lists.

**Binary min-heap.** A heap is a complete binary tree in an array. The parent of index $i$ is at index $(i-1)/2$. Each parent is smaller than its children, so the minimum is at index 0. Insertion and removal of the minimum cost $O(\log n)$. Prim's algorithm uses a heap as a priority queue.

**Disjoint set union (union-find).** This structure keeps a collection of sets. `find(v)` returns the representative of the set that contains $v$. `union(a, b)` merges two sets. With path compression and union by rank, a sequence of operations costs almost constant time per operation [8]. Kruskal's algorithm uses it to detect cycles.

---

## 3. Minimum spanning trees

### 3.1 Definition

A **spanning tree** of a connected graph is a tree that contains all $n$ vertices and uses $n-1$ edges of the graph. The **minimum spanning tree** is the spanning tree with the smallest total weight.

Example use: a courier company wants to lease the cheapest set of trunk routes so that parcels can travel between all hubs. The answer is the MST.

### 3.2 The cut property

Both MST algorithms are **greedy**: at each step they take the cheapest edge that is safe. One fact explains why this is correct.

A **cut** divides the vertices into two groups, $S$ and $V \setminus S$. An edge **crosses** the cut if its ends are in different groups.

> **Cut property.** For any cut, the cheapest edge that crosses the cut belongs to a minimum spanning tree.

*Proof sketch.* Let $e$ be the cheapest edge across the cut. Assume a minimum spanning tree $T$ does not contain $e$. Add $e$ to $T$. This creates one cycle. The cycle must cross the cut a second time, through some edge $f$. Remove $f$. The result is again a spanning tree. Its weight is not larger than the weight of $T$, because $w(e) \le w(f)$. Thus a minimum spanning tree with $e$ exists. $\blacksquare$

### 3.3 A small example

The examples in this section use this graph with five vertices and seven edges.

```mermaid
graph LR
    A ---|4| B
    A ---|2| C
    B ---|1| C
    B ---|5| D
    C ---|8| D
    C ---|10| E
    D ---|2| E
```

### 3.4 Prim's algorithm

Prim's algorithm [2] grows one tree from a start vertex. The cut is always "tree vertices against all other vertices". At each step the algorithm adds the cheapest edge that leaves the tree.

```text
PRIM(G, start)
  put (0, start) in the priority queue
  while the queue is not empty and the tree has fewer than n-1 edges
      take the cheapest entry (w, v) from the queue
      if v is in the tree: continue            // old entry, ignore it
      add v and its edge to the tree
      for each neighbour u of v that is not in the tree
          put (weight(v, u), u) in the queue
```

Trace on the example, from A:

| Step | Entry taken | Action | Tree weight |
| --- | --- | --- | --- |
| 1 | A | A joins. Queue gets A–B 4, A–C 2 | 0 |
| 2 | A–C 2 | C joins. Queue gets C–B 1, C–D 8, C–E 10 | 2 |
| 3 | C–B 1 | B joins. Queue gets B–D 5 | 3 |
| 4 | A–B 4 | B is in the tree. Ignore | 3 |
| 5 | B–D 5 | D joins. Queue gets D–E 2 | 8 |
| 6 | D–E 2 | E joins. The tree has 4 edges. Stop | 10 |

**Complexity.** Each edge enters the queue at most two times. Each queue operation costs $O(\log m)$. The total is $O(m \log m)$, which is the same as $O(m \log n)$ because $m \le n^2$.

### 3.5 Kruskal's algorithm

Kruskal's algorithm [1] looks at the whole graph. It sorts the edges and takes them from cheapest to most expensive. It rejects an edge if the two ends are already connected, because that edge would close a cycle.

```text
KRUSKAL(G)
  sort all edges by weight
  make one set for each vertex
  for each edge (u, v), cheapest first
      if find(u) == find(v): continue          // would close a cycle
      add (u, v) to the tree
      union(u, v)
      stop when the tree has n-1 edges
```

Trace on the example:

| Step | Edge | find(u), find(v) | Action | Tree weight |
| --- | --- | --- | --- | --- |
| 1 | B–C 1 | different | Add | 1 |
| 2 | A–C 2 | different | Add | 3 |
| 3 | D–E 2 | different | Add | 5 |
| 4 | A–B 4 | same | Reject: A–C–B is already a path | 5 |
| 5 | B–D 5 | different | Add. The tree has 4 edges. Stop | 10 |

Both algorithms give the weight 10 and the same four edges.

**Complexity.** The sort costs $O(m \log m)$. The union-find operations cost almost $O(m)$ in total. The sort dominates: $O(m \log m)$.

### 3.6 Comparison

| | Prim | Kruskal |
| --- | --- | --- |
| Idea | Grow one tree | Merge many small trees |
| Main data structure | Priority queue (binary heap) | Sorted edge array and union-find |
| Graph representation | Adjacency list | Edge list |
| Time | $O(m \log n)$ | $O(m \log m)$ |
| Needs a connected graph | Yes, or it finds one component | No, it gives a spanning forest |
| Can stop early | When the tree has $n-1$ edges | When the tree has $n-1$ edges |

---

## 4. The travelling salesman problem

### 4.1 Definition

Given a complete weighted graph, find the cycle of minimum total weight that visits each vertex exactly one time. Such a cycle is a **tour**. We write $\mathrm{OPT}$ for the weight of the best tour.

The decision version of the problem is NP-complete [7]. No algorithm is known that always finds the best tour in polynomial time. The practical choices are:

- an **exact** algorithm, which is correct but slow for large $n$;
- a **heuristic**, which is fast but can return a longer tour.

Our distances obey the **triangle inequality**: $w(a, c) \le w(a, b) + w(b, c)$. The direct way is never longer than a detour. This property makes the guarantee in Section 4.6 possible.

### 4.2 The MST is a lower bound

> **Claim.** For any graph with positive weights, $w(\mathrm{MST}) < \mathrm{OPT}$.

*Proof.* Take the optimal tour and remove one edge. The result is a path through all vertices. A path is a spanning tree. The MST is the cheapest spanning tree, so $w(\mathrm{MST}) \le w(\text{path}) < \mathrm{OPT}$. $\blacksquare$

The bound is useful when $n$ is too large for an exact solver. If a heuristic tour is 1.25 times the MST, then it is at most 25% longer than the best tour.

### 4.3 Brute force

Keep vertex 0 as the start. Generate each order of the other $n-1$ vertices. Compute the length of each tour and keep the best one.

**Complexity.** Time $O(n!)$, memory $O(n)$. LastMile permits brute force up to 11 points (3,628,800 orders).

### 4.4 Held-Karp dynamic programming

Held and Karp [3], and independently Bellman [4], saw that many tours share the same sub-problems. Suppose the van has visited a set $S$ of points and is now at point $j$. The best way to finish the trip does not depend on the order in which the van visited $S$. Thus we store one number for each pair $(S, j)$.

Let $dp[S][j]$ be the length of the shortest path that starts at vertex 0, visits each vertex of $S$ exactly one time, and ends at $j \in S$. Then:

$$dp[\lbrace j \rbrace][j] = w(0, j)$$

$$dp[S][j] = \min_{k \in S,\ k \ne j} \Big( dp[S \setminus \lbrace j \rbrace][k] + w(k, j) \Big)$$

$$\mathrm{OPT} = \min_{j} \Big( dp[\lbrace 1, \dots, n-1 \rbrace][j] + w(j, 0) \Big)$$

The program stores a set as a **bitmask**: bit $i$ is 1 if vertex $i+1$ is in the set. Sets are processed in increasing numeric order. This is correct because $S \setminus \lbrace j \rbrace$ is always a smaller number than $S$.

**Complexity.** There are $2^{n-1}$ sets and $n-1$ choices for $j$. Each cell examines up to $n-1$ values of $k$. Time is $O(2^n n^2)$ and memory is $O(2^n n)$. This is much better than $n!$, but it is still exponential. Memory is the first limit (Section 6.4).

### 4.5 Nearest neighbour

Start at the depot. Go to the nearest point that the van has not visited. Repeat. Return to the depot.

**Complexity.** $O(n^2)$ time. The method is simple, but it has no constant guarantee. In the worst case its tour is $\Theta(\log n)$ times the optimum [6]. The usual fault is visible in the visualiser: the van ignores a distant point and must make a long trip to it at the end.

### 4.6 The MST walk: a 2-approximation

1. Build the MST.
2. Walk around the tree depth-first from the depot. Write each vertex when the walk reaches it for the first time (preorder).
3. Visit the vertices in that order and return to the depot.

> **Claim.** If the weights obey the triangle inequality, the tour is at most $2 \cdot \mathrm{OPT}$.

*Proof.* A full walk around the tree goes along each tree edge two times. Its length is $2 \cdot w(\mathrm{MST})$. The tour follows the same walk but skips vertices that it has already visited. By the triangle inequality, a direct edge is never longer than the part of the walk that it replaces. Thus

$$w(\text{tour}) \le 2 \cdot w(\mathrm{MST}) < 2 \cdot \mathrm{OPT}$$

The last step uses Section 4.2. $\blacksquare$

This is the link between the two halves of the project. Prim and Kruskal do not solve the courier problem, but they give a route with a proven quality limit.

### 4.7 2-opt local search

2-opt [5] improves a tour that already exists. Take two edges of the tour, $(a, b)$ and $(c, d)$. Remove them. Reconnect the two pieces as $(a, c)$ and $(b, d)$. This reverses the part of the tour between $b$ and $c$. Keep the change if

$$w(a, c) + w(b, d) < w(a, b) + w(c, d)$$

Repeat until no exchange makes the tour shorter. The result is a **local optimum**.

Two tour edges that cross each other can always be improved by this exchange when the distances are straight-line distances. Thus a 2-opt tour has no crossings.

**Complexity.** One pass examines $O(n^2)$ pairs. The number of passes is small in practice. There is no guarantee that the local optimum is the global optimum.

### 4.8 Summary of the solvers

| Solver | Type | Time | Memory | Guarantee |
| --- | --- | --- | --- | --- |
| Brute force | Exact | $O(n!)$ | $O(n)$ | Optimal |
| Held-Karp | Exact | $O(2^n n^2)$ | $O(2^n n)$ | Optimal |
| Nearest neighbour | Heuristic | $O(n^2)$ | $O(n)$ | None ($\Theta(\log n)$ worst case) |
| MST walk | Approximation | $O(m \log n)$ | $O(n + m)$ | At most $2 \cdot \mathrm{OPT}$ |
| 2-opt | Local search | $O(n^2)$ per pass | $O(1)$ extra | Not worse than its start tour |

---

## 5. Design and implementation

### 5.1 Structure

```mermaid
flowchart LR
    F[Points file or random points] --> G[graph.c<br/>adjacency lists + edge array]
    G --> P[mst.c: Prim<br/>heap.c]
    G --> K[mst.c: Kruskal<br/>dsu.c]
    G --> M[Distance matrix]
    M --> X[tsp.c: brute force, Held-Karp]
    M --> H[tsp.c: nearest neighbour, 2-opt]
    P --> W[tsp.c: MST walk]
    W --> H
    X --> R[Report]
    H --> R
    K --> R
    A[mem.c<br/>tracked malloc] -.-> G
    A -.-> P
    A -.-> X
    A -.-> R
```

| File | Lines | Content |
| --- | --- | --- |
| `src/lastmile.h` | 92 | All types and function declarations |
| `src/mem.c` | 62 | Allocation wrappers that count blocks and bytes |
| `src/graph.c` | 139 | Graph, file reader, distance functions |
| `src/heap.c` | 34 | Binary min-heap |
| `src/dsu.c` | 30 | Union-find |
| `src/mst.c` | 62 | Prim and Kruskal |
| `src/tsp.c` | 174 | Five TSP solvers |
| `src/main.c` | 158 | Command line, report, benchmark |
| `tests/test.c` | 78 | Property tests |
| `docs/` | — | Web visualiser (JavaScript) |

### 5.2 The graph in memory

```c
typedef struct AdjNode {        /* one node of an adjacency linked list */
    int to;
    double w;
    struct AdjNode *next;
} AdjNode;

typedef struct {
    int n, vcap;                /* vertices used / allocated */
    char **name;
    double *x, *y;
    AdjNode **adj;              /* adj[v] = head of the list of v */
    Edge *edges;                /* dynamic array of all edges */
    int m, ecap;                /* edges used / allocated */
} Graph;
```

The program uses three allocation patterns.

**Pattern 1: an array that grows.** The file reader does not know how many points follow. When the array is full, `realloc` doubles its capacity. Doubling makes the average cost of one insertion $O(1)$, because the program copies each element only a constant number of times on average.

```c
if (g->m == g->ecap) {
    g->ecap = g->ecap ? g->ecap * 2 : 16;
    g->edges = xrealloc(g->edges, g->ecap * sizeof *g->edges);
}
g->edges[g->m++] = (Edge){u, v, w};
```

**Pattern 2: one block for each node.** Each edge adds one node to the list of each of its two ends. The node goes to the head of the list in $O(1)$.

```c
AdjNode *node = xmalloc(sizeof *node);
node->to = to;
node->w = w;
node->next = g->adj[from];
g->adj[from] = node;
```

**Pattern 3: one large block whose size depends on the input.** The Held-Karp table has $2^{n-1}(n-1)$ cells. The program computes the size at run time and requests the table in one call.

```c
size_t sets = (size_t)1 << (n - 1);
double  *dp  = xmalloc(sets * (n - 1) * sizeof *dp);   /* 8 bytes per cell */
uint8_t *par = xmalloc(sets * (n - 1));                /* 1 byte per cell  */
```

### 5.3 Memory tracking

All code calls `xmalloc`, `xcalloc`, `xrealloc` and `xfree` in place of the standard functions. Each wrapper puts a small header before the block. The header stores the size of the block.

```text
  pointer from malloc          pointer that the caller gets
  |                            |
  v                            v
  +----------------------------+--------------------------------+
  | header: size of the block  | the block that the caller uses |
  +----------------------------+--------------------------------+
```

`xfree` reads the header, so it knows how many bytes to subtract from the live total. The program can thus report four numbers at any time: blocks allocated, blocks released, bytes in use now, and the peak.

Three rules keep the memory correct:

1. **One owner.** Each structure has one `_free` function (`graph_free`, `mst_free`, `tour_free`, `heap_free`, `dsu_free`). The function that creates a structure documents which function releases it.
2. **Read before release.** The list loop reads `p->next` before it calls `xfree(p)`. This prevents a dangling pointer.
3. **Refuse, do not crash.** `tsp_held_karp` returns an error value when $n > 20$. It does not request a table that cannot fit. If `malloc` fails, the program prints a message and stops.

Two tools check the rules. The test program asserts that the live byte count is zero and that the number of allocations equals the number of releases. The tests also run with AddressSanitizer and UndefinedBehaviorSanitizer (`-fsanitize=address,undefined`), which report a leak, a use after free, or a double free.

### 5.4 The web visualiser

The visualiser in `docs/` implements the same algorithms in JavaScript. Each function also records a list of steps: the edges in the tree, the edges under examination, the line of pseudocode, and a sentence that explains the step. The page replays the steps on a map. The user can add points, change the depot, move through the steps, and compare all methods in one table. A slider shows the memory that the C program requests for 4 to 30 points.

### 5.5 Tests

`make test` runs two programs.

`tests/test.c` checks properties from the theory on 240 random instances with 2 to 13 points:

| Property | Source |
| --- | --- |
| Prim and Kruskal give the same total weight and $n-1$ edges | Section 3 |
| Held-Karp and brute force give the same length | Sections 4.3, 4.4 |
| MST weight is less than the optimal tour length | Section 4.2 |
| Each heuristic tour is not shorter than the optimum | Definition of optimum |
| MST walk is at most 2 times the optimum and 2 times the MST | Section 4.6 |
| 2-opt does not make a tour longer | Section 4.7 |
| A tour is a permutation of the vertices | Definition of tour |
| No block is still allocated at the end | Section 5.3 |

`tests/web.test.mjs` runs the C program and the JavaScript algorithms on the same data and compares seven numbers. They agree to 0.1 km.

---

## 6. Experiments

### 6.1 Setup

| Item | Value |
| --- | --- |
| Processor | AMD Ryzen 9 5900X (shared server, 8 cores available) |
| Compiler | GCC 13.3.0, flags `-std=c11 -O2` |
| Timer | `clock()`, processor time |
| Case study | 16 hubs in India, great-circle (haversine) distances |
| Random instances | Points with integer coordinates in a 1000 × 1000 square, Euclidean distances |
| Instances per size | 30 for $n \le 16$, 10 for $18 \le n \le 200$, 3 for $n \ge 500$ |
| Reproduce | `make bench` writes `results/bench.csv`; seeds are fixed in `src/main.c` |

Other users ran work on the server at the same time. The times are thus approximate. The route lengths and the memory values are exact and repeatable.

### 6.2 Case study: 16 courier hubs

The data file `data/india_hubs.txt` holds 16 cities. The distances are straight lines on the globe, not road distances.

**Minimum spanning tree.** Prim and Kruskal both return 15 edges with a total of 5,815.8 km. Kruskal examined only 19 of the 120 sorted edges before the tree was complete.

**Courier tour from Nagpur.**

| Method | Length (km) | Above optimum |
| --- | ---: | ---: |
| MST (lower bound, not a route) | 5,815.8 | — |
| Held-Karp (exact) | 7,429.8 | 0.0% |
| Nearest neighbour | 9,760.3 | +31.4% |
| Nearest neighbour, then 2-opt | 7,636.2 | +2.8% |
| MST walk | 9,208.6 | +23.9% |
| MST walk, then 2-opt | 7,429.8 | 0.0% |

The optimal tour is: Nagpur → Bhubaneswar → Kolkata → Guwahati → Patna → Lucknow → Delhi → Jaipur → Bhopal → Ahmedabad → Mumbai → Pune → Kochi → Bengaluru → Chennai → Hyderabad → Nagpur.

Three observations:

- The nearest neighbour route leaves Guwahati for the end. The last two legs, Ahmedabad to Guwahati and Guwahati to Nagpur, are 1,967 km and 1,402 km.
- The MST walk is 1.58 times the MST. This is inside the proven limit of 2.
- Held-Karp needs about 10 ms and 4.2 MB for 16 points. The search space has 653,837,184,000 tours, but the table has only 491,520 cells, and the solver fills half of them.

![The visualiser during 2-opt on the India hubs](../media/ui-2opt.png)

*Figure 1. The visualiser shows one 2-opt exchange. The dashed edges leave the route and the blue edges replace them.*

### 6.3 Route quality on random instances

![Tour length divided by the optimal length](figures/tour-quality.svg)

*Figure 2. Mean ratio of heuristic tour length to the optimal length, for 5 to 20 points.*

| $n$ | Nearest neighbour | + 2-opt | MST walk | + 2-opt |
| ---: | ---: | ---: | ---: | ---: |
| 5 | 1.022 | 1.000 | 1.025 | 1.000 |
| 8 | 1.068 | 1.004 | 1.102 | 1.008 |
| 10 | 1.150 | 1.003 | 1.151 | 1.004 |
| 12 | 1.158 | 1.010 | 1.183 | 1.020 |
| 14 | 1.155 | 1.018 | 1.185 | 1.010 |
| 16 | 1.132 | 1.033 | 1.201 | 1.031 |
| 18 | 1.161 | 1.038 | 1.224 | 1.030 |
| 20 | 1.203 | 1.018 | 1.204 | 1.026 |

Without 2-opt, both heuristics move away from the optimum as $n$ grows: about 20% above it at 20 points. The MST walk is a little worse than nearest neighbour on average, although only the MST walk has a guarantee. With 2-opt, both stay within 4% of the optimum.

For larger instances the optimum is not known. The table below divides by the MST weight (Section 4.2). The true gap to the optimum is smaller than these values show.

| $n$ | Nearest neighbour / MST | + 2-opt | MST walk / MST | + 2-opt |
| ---: | ---: | ---: | ---: | ---: |
| 50 | 1.423 | 1.249 | 1.519 | 1.257 |
| 100 | 1.483 | 1.251 | 1.543 | 1.263 |
| 200 | 1.440 | 1.211 | 1.522 | 1.228 |
| 500 | 1.431 | 1.218 | 1.519 | 1.234 |
| 1000 | 1.378 | 1.201 | 1.526 | 1.228 |

The MST walk stays near 1.52 times the MST, well below the limit of 2.

### 6.4 Time and memory of the exact solvers

![Run time of brute force and Held-Karp](figures/exact-time.svg)

*Figure 3. Run time of the two exact solvers. The vertical axis is logarithmic.*

![Peak memory of Held-Karp](figures/exact-memory.svg)

*Figure 4. Peak heap use of Held-Karp.*

| $n$ | Brute force (ms) | Held-Karp (ms) | Held-Karp peak memory (MB) |
| ---: | ---: | ---: | ---: |
| 8 | 0.050 | 0.004 | 0.008 |
| 9 | 0.396 | 0.010 | 0.018 |
| 10 | 3.59 | 0.048 | 0.040 |
| 11 | 36.3 | 0.142 | 0.088 |
| 12 | — | 0.303 | 0.193 |
| 14 | — | 1.63 | 0.914 |
| 16 | — | 7.93 | 4.22 |
| 18 | — | 39.4 | 19.1 |
| 20 | — | 210 | 85.5 |

The measurements agree with the theory:

- One more point makes brute force about 10 times slower near $n = 10$ (factor $n-1$).
- Two more points make Held-Karp about 5 times slower (factor $4(n+2)^2/n^2$).
- The table size follows the formula $2^{n-1}(n-1) \times 9$ bytes exactly. For $n = 20$ the formula gives 89,653,248 bytes, which is 85.5 MB.

The same formula gives 3.4 GB for 25 points and 130 GB for 30 points. Memory stops Held-Karp before time does.

### 6.5 Prim against Kruskal

| $n$ | Edges | Prim (ms) | Kruskal (ms) | Graph memory (MB) |
| ---: | ---: | ---: | ---: | ---: |
| 50 | 1,225 | 0.035 | 0.085 | 0.09 |
| 100 | 4,950 | 0.145 | 0.403 | 0.36 |
| 200 | 19,900 | 0.572 | 1.91 | 1.42 |
| 500 | 124,750 | 5.29 | 14.8 | 7.73 |
| 1000 | 499,500 | 58.5 | 65.0 | 30.9 |

Prim is faster in each row. These graphs are complete, so the edge sort in Kruskal has much work. At 1,000 points the difference becomes small. A probable cause is that the heap and the linked lists no longer fit in the processor cache, but we did not measure this. Both algorithms return the same total weight in every run.

---

## 7. Discussion

**The tree and the tour need each other.** The MST does not answer the courier question. But it gives the lower bound that lets us judge a heuristic, and the starting tour for the best result in the case study.

**Exact methods end early.** Dynamic programming moves the limit from 11 points to 20 points. That is a large gain, but a van with 100 parcels is far outside this limit. Real delivery planning must use heuristics.

**A simple repair step is very effective.** 2-opt is about 20 lines of C. It reduced the gap of the nearest neighbour route on the India hubs from 31.4% to 2.8%.

**Dynamic memory is part of the algorithm design.** The choice between brute force and Held-Karp is a choice between time and memory. The tracker makes that cost visible: 4.22 MB of the 4.23 MB peak in the case study is the Held-Karp table.

**The real problem is richer.** A courier company has many vans, vehicle capacity, delivery time windows, one-way roads and traffic. That problem is the vehicle routing problem. It contains the travelling salesman problem as a special case, so it is at least as hard.

---

## 8. Limits and future work

- **Straight-line distances.** The project does not use road data. A next step is to load a road graph, compute shortest paths between the stops (Dijkstra's algorithm), and use those distances as edge weights.
- **One vehicle.** The project has no capacity limit and no time windows.
- **Dense-graph Prim.** For a complete graph, an array-based Prim runs in $O(n^2)$ and needs no heap. We did not implement it.
- **Better guarantees.** The Christofides algorithm [11] gives a tour of at most 1.5 times the optimum. It needs a minimum-weight perfect matching, which is outside the scope of this course.
- **Stronger local search.** Or-opt and the Lin-Kernighan method usually give shorter tours than 2-opt [12].
- **Timing.** We measured on a shared server. A quiet machine would give more stable times.

---

## 9. Conclusion

We modelled a courier route as a graph problem and built the solution in C with dynamically allocated data structures. Prim's and Kruskal's algorithms gave the same minimum spanning tree of 5,816 km for 16 Indian hubs. The spanning tree is not a route, but it gave a lower bound and a route with a proven limit of two times the optimum. Held-Karp dynamic programming found the optimal route of 7,430 km in 10 ms, and its memory use doubled with each added point. The MST walk with 2-opt found the same optimal route with almost no memory. The main lesson is that a clear model, the correct data structure, and a measured comparison turn a problem with 653 billion candidates into one that a small program solves.

---

## References

1. J. B. Kruskal, "On the shortest spanning subtree of a graph and the traveling salesman problem," *Proceedings of the American Mathematical Society*, vol. 7, no. 1, pp. 48–50, 1956.
2. R. C. Prim, "Shortest connection networks and some generalizations," *Bell System Technical Journal*, vol. 36, no. 6, pp. 1389–1401, 1957.
3. M. Held and R. M. Karp, "A dynamic programming approach to sequencing problems," *Journal of the Society for Industrial and Applied Mathematics*, vol. 10, no. 1, pp. 196–210, 1962.
4. R. Bellman, "Dynamic programming treatment of the travelling salesman problem," *Journal of the ACM*, vol. 9, no. 1, pp. 61–63, 1962.
5. G. A. Croes, "A method for solving traveling-salesman problems," *Operations Research*, vol. 6, no. 6, pp. 791–812, 1958.
6. D. J. Rosenkrantz, R. E. Stearns and P. M. Lewis II, "An analysis of several heuristics for the traveling salesman problem," *SIAM Journal on Computing*, vol. 6, no. 3, pp. 563–581, 1977.
7. R. M. Karp, "Reducibility among combinatorial problems," in *Complexity of Computer Computations*, Plenum Press, 1972, pp. 85–103.
8. R. E. Tarjan, "Efficiency of a good but not linear set union algorithm," *Journal of the ACM*, vol. 22, no. 2, pp. 215–225, 1975.
9. T. H. Cormen, C. E. Leiserson, R. L. Rivest and C. Stein, *Introduction to Algorithms*, 3rd ed., MIT Press, 2009.
10. B. W. Kernighan and D. M. Ritchie, *The C Programming Language*, 2nd ed., Prentice Hall, 1988.
11. N. Christofides, "Worst-case analysis of a new heuristic for the travelling salesman problem," Report 388, Graduate School of Industrial Administration, Carnegie Mellon University, 1976.
12. D. L. Applegate, R. E. Bixby, V. Chvátal and W. J. Cook, *The Traveling Salesman Problem: A Computational Study*, Princeton University Press, 2006.

---

## Appendix A. How to reproduce

```sh
make            # build ./lastmile
make test       # property tests with sanitizers, then the C against JavaScript check
make demo       # report for data/india_hubs.txt, depot Nagpur
make bench      # write results/bench.csv
python3 scripts/figures.py    # draw the figures in paper/figures/
```

## Appendix B. Input format

A file for points on the globe (name, latitude, longitude; distances in km):

```text
# comment
metric haversine
Delhi   28.61 77.21
Mumbai  19.08 72.88
```

A file for points on a flat plan (name, x, y; straight-line distances):

```text
metric euclid
Depot   120 45
Shop    300 80
```
