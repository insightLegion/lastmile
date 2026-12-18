/* Minimum spanning tree: the cheapest set of edges that connects all
 * vertices. Both algorithms are greedy and both give the same total. */
#include "lastmile.h"
#include <stdlib.h>
#include <string.h>

/* Prim: grow one tree from `start`. Always add the cheapest edge that
 * leaves the tree. Adjacency lists + binary heap: O(E log E). */
Mst prim(const Graph *g, int start) {
    int n = g->n;
    Mst t = { xmalloc((n > 1 ? n - 1 : 1) * sizeof(Edge)), 0, 0.0, 0 };
    char *in_tree = xcalloc(n, 1);
    Heap h = {0};

    heap_push(&h, (HeapItem){0.0, start, -1});
    while (h.n > 0 && t.count < n - 1) {
        HeapItem it = heap_pop(&h);
        if (in_tree[it.v]) continue;            /* stale entry: skip it */
        in_tree[it.v] = 1;
        if (it.from >= 0) {
            t.edges[t.count++] = (Edge){it.from, it.v, it.key};
            t.total += it.key;
        }
        for (AdjNode *p = g->adj[it.v]; p; p = p->next)
            if (!in_tree[p->to]) {
                heap_push(&h, (HeapItem){p->w, p->to, it.v});
                t.ops++;
            }
    }
    heap_free(&h);
    xfree(in_tree);
    return t;
}

static int by_weight(const void *a, const void *b) {
    double x = ((const Edge *)a)->w, y = ((const Edge *)b)->w;
    return (x > y) - (x < y);
}

/* Kruskal: sort all edges. Take each edge, cheapest first, unless it
 * closes a cycle. The sort dominates: O(E log E). */
Mst kruskal(const Graph *g) {
    int n = g->n;
    Mst t = { xmalloc((n > 1 ? n - 1 : 1) * sizeof(Edge)), 0, 0.0, 0 };
    Edge *sorted = xmalloc((g->m ? g->m : 1) * sizeof(Edge));
    if (g->m) memcpy(sorted, g->edges, g->m * sizeof(Edge));
    qsort(sorted, g->m, sizeof(Edge), by_weight);

    Dsu d = dsu_new(n);
    for (int i = 0; i < g->m && t.count < n - 1; i++) {
        t.ops++;
        if (dsu_union(&d, sorted[i].u, sorted[i].v)) {
            t.edges[t.count++] = sorted[i];
            t.total += sorted[i].w;
        }
    }
    dsu_free(&d);
    xfree(sorted);
    return t;
}

void mst_free(Mst *t) { xfree(t->edges); t->edges = NULL; t->count = 0; }
