/* Disjoint set union. Each set is a tree; find() returns the root.
 * Path compression and union by rank make each operation almost O(1).
 * Kruskal's algorithm uses it to ask: "are u and v already connected?" */
#include "lastmile.h"

Dsu dsu_new(int n) {
    Dsu d = { xmalloc(n * sizeof(int)), xcalloc(n, sizeof(int)) };
    for (int i = 0; i < n; i++) d.parent[i] = i;
    return d;
}

int dsu_find(Dsu *d, int v) {
    while (d->parent[v] != v) {
        d->parent[v] = d->parent[d->parent[v]];     /* path halving */
        v = d->parent[v];
    }
    return v;
}

int dsu_union(Dsu *d, int a, int b) {
    a = dsu_find(d, a);
    b = dsu_find(d, b);
    if (a == b) return 0;
    if (d->rank[a] < d->rank[b]) { int t = a; a = b; b = t; }
    d->parent[b] = a;
    if (d->rank[a] == d->rank[b]) d->rank[a]++;
    return 1;
}

void dsu_free(Dsu *d) { xfree(d->parent); xfree(d->rank); }
