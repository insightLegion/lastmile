/* LastMile: courier route optimisation with graph algorithms.
 * One header for the whole C core. Each .c file implements one section. */
#ifndef LASTMILE_H
#define LASTMILE_H
#include <stddef.h>

/* ---------- mem.c : tracked dynamic memory ---------- */
typedef struct {
    size_t allocs, frees;   /* number of blocks requested and released   */
    size_t live_bytes;      /* bytes in use now                           */
    size_t peak_bytes;      /* largest value live_bytes reached           */
    size_t total_bytes;     /* sum of all bytes ever requested            */
} MemStats;
void    *xmalloc(size_t n);
void    *xcalloc(size_t count, size_t size);
void    *xrealloc(void *p, size_t n);
void     xfree(void *p);
MemStats mem_stats(void);
void     mem_reset_peak(void);

/* ---------- graph.c : weighted undirected graph ---------- */
typedef struct AdjNode {        /* one node of an adjacency linked list */
    int to;
    double w;
    struct AdjNode *next;
} AdjNode;

typedef struct { int u, v; double w; } Edge;

typedef struct {
    int n, vcap;                /* vertices used / allocated            */
    char **name;
    double *x, *y;              /* x = longitude or x, y = latitude or y */
    AdjNode **adj;              /* adj[v] = head of the list of v       */
    Edge *edges;                /* dynamic array of all edges           */
    int m, ecap;                /* edges used / allocated               */
} Graph;

typedef enum { EUCLID, HAVERSINE } Metric;

Graph  *graph_new(void);
int     graph_add_vertex(Graph *g, const char *name, double x, double y);
void    graph_add_edge(Graph *g, int u, int v, double w);
void    graph_complete(Graph *g, Metric metric);   /* join every pair  */
Graph  *graph_load(const char *path);              /* NULL on error    */
Graph  *graph_random(int n, unsigned seed);
double *graph_matrix(const Graph *g);              /* n*n distances    */
int     graph_find(const Graph *g, const char *name);
void    graph_free(Graph *g);

/* ---------- heap.c : binary min-heap (priority queue) ---------- */
typedef struct { double key; int v, from; } HeapItem;
typedef struct { HeapItem *a; int n, cap; } Heap;
void     heap_push(Heap *h, HeapItem it);
HeapItem heap_pop(Heap *h);                        /* h->n must be > 0 */
void     heap_free(Heap *h);

/* ---------- dsu.c : disjoint set union (union-find) ---------- */
typedef struct { int *parent, *rank; } Dsu;
Dsu  dsu_new(int n);
int  dsu_find(Dsu *d, int v);
int  dsu_union(Dsu *d, int a, int b);              /* 0 if already joined */
void dsu_free(Dsu *d);

/* ---------- mst.c : minimum spanning tree ---------- */
typedef struct {
    Edge *edges;        /* count edges; count == n-1 if the graph is connected */
    int count;
    double total;
    long ops;           /* heap pushes (Prim) or edges examined (Kruskal) */
} Mst;
Mst  prim(const Graph *g, int start);
Mst  kruskal(const Graph *g);
void mst_free(Mst *t);

/* ---------- tsp.c : travelling salesman problem ---------- */
#define BRUTE_MAX 11    /* (n-1)! tours: 3.6 million at n = 11            */
#define HK_MAX    20    /* 2^(n-1) * (n-1) table cells: 86 MB at n = 20   */
typedef struct {
    int *order;         /* order[0..n-1]; the tour returns to order[0]    */
    int n;
    double cost;
} Tour;
double tour_cost(const double *d, const int *order, int n);
Tour   tsp_brute(const double *d, int n);                  /* n <= BRUTE_MAX */
Tour   tsp_held_karp(const double *d, int n);              /* n <= HK_MAX    */
Tour   tsp_nearest(const double *d, int n, int start);
Tour   tsp_mst_approx(const double *d, const Mst *t, int n, int start);
long   tsp_two_opt(const double *d, Tour *t);              /* returns swaps  */
void   tour_free(Tour *t);

#endif
