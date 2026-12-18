/* Self-check: build with `make test`. Each assert states one property
 * that the theory says must hold. */
#include "../src/lastmile.h"
#include <assert.h>
#include <math.h>
#include <stdio.h>

#define NEAR(a, b) (fabs((a) - (b)) < 1e-6)

int main(void) {
    /* Heap returns keys in ascending order. */
    Heap h = {0};
    double keys[] = {5, 1, 4, 1, 9, 2, 6};
    for (int i = 0; i < 7; i++) heap_push(&h, (HeapItem){keys[i], i, -1});
    for (double last = -1; h.n > 0;) { HeapItem it = heap_pop(&h); assert(it.key >= last); last = it.key; }
    heap_free(&h);

    /* Union-find joins sets and detects a cycle edge. */
    Dsu s = dsu_new(4);
    assert(dsu_union(&s, 0, 1) && dsu_union(&s, 2, 3) && dsu_union(&s, 1, 2));
    assert(!dsu_union(&s, 0, 3));
    dsu_free(&s);

    /* A hand-made graph with a known MST: square 0-1-2-3 with one diagonal. */
    Graph *q = graph_new();
    for (int i = 0; i < 4; i++) graph_add_vertex(q, "v", 0, 0);
    graph_add_edge(q, 0, 1, 1); graph_add_edge(q, 1, 2, 2); graph_add_edge(q, 2, 3, 3);
    graph_add_edge(q, 3, 0, 4); graph_add_edge(q, 0, 2, 5);
    Mst qp = prim(q, 0), qk = kruskal(q);
    assert(NEAR(qp.total, 6) && NEAR(qk.total, 6) && qp.count == 3 && qk.count == 3);
    mst_free(&qp); mst_free(&qk); graph_free(q);

    /* Random instances: the properties from the paper. */
    for (int n = 2; n <= 13; n++)
        for (unsigned seed = 1; seed <= 20; seed++) {
            Graph *g = graph_random(n, seed * 97 + n);
            double *d = graph_matrix(g);
            Mst p = prim(g, seed % n), k = kruskal(g);
            assert(p.count == n - 1 && k.count == n - 1);
            assert(NEAR(p.total, k.total));                 /* Prim == Kruskal */

            Tour hk = tsp_held_karp(d, n);
            assert(NEAR(hk.cost, tour_cost(d, hk.order, n)));
            if (n <= 9) {
                Tour bf = tsp_brute(d, n);
                assert(NEAR(bf.cost, hk.cost));             /* both exact */
                tour_free(&bf);
            }
            if (n >= 3) assert(k.total < hk.cost + 1e-9);   /* MST <= optimal tour */

            Tour nn = tsp_nearest(d, n, 0), ap = tsp_mst_approx(d, &p, n, 0);
            assert(nn.cost > hk.cost - 1e-6 && ap.cost > hk.cost - 1e-6);
            assert(ap.cost < 2 * hk.cost + 1e-6);           /* 2-approximation */
            assert(ap.cost < 2 * k.total + 1e-6);
            double before = nn.cost;
            tsp_two_opt(d, &nn); tsp_two_opt(d, &ap);
            assert(nn.cost < before + 1e-6 && nn.cost > hk.cost - 1e-6 && ap.cost > hk.cost - 1e-6);
            for (int i = 0, seen = 0; i < n; i++) {         /* a tour is a permutation */
                assert(!(seen >> nn.order[i] & 1));
                seen |= 1 << nn.order[i];
            }
            tour_free(&hk); tour_free(&nn); tour_free(&ap);
            xfree(d); mst_free(&p); mst_free(&k); graph_free(g);
        }

    /* Too-large inputs are refused, not attempted. */
    Graph *big = graph_random(HK_MAX + 1, 7);
    double *bd = graph_matrix(big);
    Tour refuse = tsp_held_karp(bd, big->n);
    assert(refuse.cost < 0);
    tour_free(&refuse); xfree(bd); graph_free(big);

    /* Every block that was allocated is free again. */
    MemStats m = mem_stats();
    assert(m.live_bytes == 0 && m.allocs == m.frees);
    printf("all tests passed (%zu blocks allocated and freed, peak %.1f KB)\n", m.allocs, m.peak_bytes / 1024.0);
    return 0;
}
