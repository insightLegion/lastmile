/* Travelling salesman problem: the shortest closed tour that visits every
 * vertex once. Two exact solvers and three heuristics.
 * All solvers read distances from an n*n matrix d[i*n + j]. */
#include "lastmile.h"
#include <float.h>
#include <stdint.h>
#include <string.h>

double tour_cost(const double *d, const int *order, int n) {
    double c = 0;
    for (int i = 0; i < n; i++) c += d[order[i] * n + order[(i + 1) % n]];
    return c;
}

void tour_free(Tour *t) { xfree(t->order); t->order = NULL; }

/* ---- Exact 1: brute force. Try every order of vertices 1..n-1.
 * Vertex 0 stays first, so there are (n-1)! tours. O(n!) time. ---- */
static void permute(const double *d, int n, int *perm, int k, double sofar, Tour *best) {
    if (k == n) {
        double c = sofar + d[perm[n - 1] * n + perm[0]];
        if (c < best->cost) {
            best->cost = c;
            memcpy(best->order, perm, n * sizeof(int));
        }
        return;
    }
    for (int i = k; i < n; i++) {
        int t = perm[k]; perm[k] = perm[i]; perm[i] = t;
        permute(d, n, perm, k + 1, sofar + d[perm[k - 1] * n + perm[k]], best);
        t = perm[k]; perm[k] = perm[i]; perm[i] = t;        /* undo the swap */
    }
}

Tour tsp_brute(const double *d, int n) {
    Tour best = { xmalloc(n * sizeof(int)), n, DBL_MAX };
    int *perm = xmalloc(n * sizeof(int));
    for (int i = 0; i < n; i++) perm[i] = best.order[i] = i;
    if (n > BRUTE_MAX) best.cost = -1;                      /* too large */
    else if (n < 3) best.cost = tour_cost(d, perm, n);
    else permute(d, n, perm, 1, 0.0, &best);
    xfree(perm);
    return best;
}

/* ---- Exact 2: Held-Karp dynamic programming.
 * dp[S][j] = cheapest path that starts at vertex 0, visits every vertex
 * of the set S, and ends at j (j in S). S is a bitmask over vertices
 * 1..n-1. dp[S][j] = min over k in S\{j} of dp[S\{j}][k] + d(k, j).
 * Time O(2^n * n^2), memory O(2^n * n). The table is one malloc whose
 * size is known only at run time. ---- */
Tour tsp_held_karp(const double *d, int n) {
    Tour best = { xmalloc(n * sizeof(int)), n, -1 };
    for (int i = 0; i < n; i++) best.order[i] = i;
    if (n > HK_MAX) return best;                            /* too large */
    if (n < 3) { best.cost = tour_cost(d, best.order, n); return best; }

    int m = n - 1;                                          /* vertices 1..n-1 */
    size_t sets = (size_t)1 << m;
    double  *dp  = xmalloc(sets * m * sizeof *dp);
    uint8_t *par = xmalloc(sets * m);                       /* previous vertex */

    for (size_t S = 1; S < sets; S++)
        for (int j = 0; j < m; j++) {
            if (!(S >> j & 1)) continue;
            size_t prev = S ^ ((size_t)1 << j);
            double bestc = DBL_MAX;
            int bestk = 0;
            if (prev == 0) bestc = d[0 * n + (j + 1)];      /* 0 -> j directly */
            else
                for (int k = 0; k < m; k++)
                    if (prev >> k & 1) {
                        double c = dp[prev * m + k] + d[(k + 1) * n + (j + 1)];
                        if (c < bestc) { bestc = c; bestk = k; }
                    }
            dp[S * m + j] = bestc;
            par[S * m + j] = (uint8_t)bestk;
        }

    size_t S = sets - 1;                                    /* close the tour */
    int last = 0;
    best.cost = DBL_MAX;
    for (int j = 0; j < m; j++) {
        double c = dp[S * m + j] + d[(j + 1) * n + 0];
        if (c < best.cost) { best.cost = c; last = j; }
    }
    for (int pos = n - 1; pos >= 1; pos--) {                /* walk back */
        best.order[pos] = last + 1;
        int k = par[S * m + last];
        S ^= (size_t)1 << last;
        last = k;
    }
    best.order[0] = 0;
    xfree(dp);
    xfree(par);
    return best;
}

/* ---- Heuristic 1: nearest neighbour. From the current stop, go to the
 * closest stop not yet visited. O(n^2). No quality guarantee. ---- */
Tour tsp_nearest(const double *d, int n, int start) {
    Tour t = { xmalloc(n * sizeof(int)), n, 0 };
    char *seen = xcalloc(n, 1);
    int cur = start;
    for (int i = 0; i < n; i++) {
        t.order[i] = cur;
        seen[cur] = 1;
        int next = -1;
        for (int v = 0; v < n; v++)
            if (!seen[v] && (next < 0 || d[cur * n + v] < d[cur * n + next])) next = v;
        cur = next;
    }
    xfree(seen);
    t.cost = tour_cost(d, t.order, n);
    return t;
}

/* ---- Heuristic 2: MST 2-approximation. Walk the MST in preorder (depth
 * first) and skip vertices already visited. With triangle inequality the
 * tour is at most 2 * optimal, because MST <= optimal tour and the walk
 * uses each tree edge twice. O(n) after the MST is known. ---- */
Tour tsp_mst_approx(const double *d, const Mst *mst, int n, int start) {
    Tour t = { xmalloc(n * sizeof(int)), n, 0 };
    AdjNode **child = xcalloc(n, sizeof *child);            /* tree as lists */
    for (int i = 0; i < mst->count; i++) {
        Edge e = mst->edges[i];
        AdjNode *a = xmalloc(sizeof *a), *b = xmalloc(sizeof *b);
        *a = (AdjNode){e.v, e.w, child[e.u]}; child[e.u] = a;
        *b = (AdjNode){e.u, e.w, child[e.v]}; child[e.v] = b;
    }
    int *stack = xmalloc((2 * n + 1) * sizeof(int)), top = 0, count = 0;
    char *seen = xcalloc(n, 1);
    stack[top++] = start;
    while (top > 0) {                                       /* DFS, own stack */
        int v = stack[--top];
        if (seen[v]) continue;
        seen[v] = 1;
        t.order[count++] = v;
        for (AdjNode *p = child[v]; p; p = p->next)
            if (!seen[p->to]) stack[top++] = p->to;
    }
    for (int v = 0; v < n; v++)
        for (AdjNode *p = child[v], *next; p; p = next) { next = p->next; xfree(p); }
    xfree(child); xfree(stack); xfree(seen);
    t.cost = tour_cost(d, t.order, n);
    return t;
}

/* ---- Heuristic 3: 2-opt local search. Remove two edges of the tour and
 * reconnect the two paths the other way (this reverses one segment).
 * Keep the change if the tour gets shorter. Stop at a local optimum.
 * It removes every crossing of two tour edges. ---- */
long tsp_two_opt(const double *d, Tour *t) {
    int n = t->n, *o = t->order, improved = 1;
    long swaps = 0;
    while (improved) {
        improved = 0;
        for (int i = 0; i < n - 1; i++)
            for (int j = i + 2; j < n; j++) {
                if (i == 0 && j == n - 1) continue;         /* same two edges */
                int a = o[i], b = o[i + 1], c = o[j], e = o[(j + 1) % n];
                double gain = d[a * n + b] + d[c * n + e] - d[a * n + c] - d[b * n + e];
                if (gain > 1e-9) {
                    for (int lo = i + 1, hi = j; lo < hi; lo++, hi--) {
                        int tmp = o[lo]; o[lo] = o[hi]; o[hi] = tmp;
                    }
                    improved = 1;
                    swaps++;
                }
            }
    }
    t->cost = tour_cost(d, o, n);
    return swaps;
}
