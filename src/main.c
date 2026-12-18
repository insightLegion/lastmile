/* LastMile command line.
 *   lastmile FILE [--start NAME]     report for a file of delivery points
 *   lastmile --random N [--seed S]   report for N random points
 *   lastmile --bench                 benchmark table (CSV) on random points */
#include "lastmile.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static double now_ms(void) { return 1000.0 * clock() / CLOCKS_PER_SEC; }

/* Turn the tour so that it begins at `start`. The cost does not change. */
static void rotate(Tour *t, int start) {
    int *o = xmalloc(t->n * sizeof(int)), at = 0;
    while (t->order[at] != start) at++;
    for (int i = 0; i < t->n; i++) o[i] = t->order[(at + i) % t->n];
    xfree(t->order);
    t->order = o;
}

static void print_tour(const Graph *g, const char *label, const Tour *t, double ref, double ms) {
    printf("  %-22s %10.1f", label, t->cost);
    if (ref > 0) printf("   %+6.1f%%", 100.0 * (t->cost / ref - 1));
    else         printf("          ");
    printf("   %8.3f ms\n", ms);
    if (g->n <= 24) {
        printf("      ");
        for (int i = 0; i < t->n; i++) printf("%s -> ", g->name[t->order[i]]);
        printf("%s\n", g->name[t->order[0]]);
    }
}

static int report(Graph *g, int start) {
    int n = g->n;
    double t0, ms;
    printf("LastMile report: %d delivery points, %d edges\n\n", n, g->m);

    printf("1. Minimum spanning tree (cheapest network that connects all points)\n");
    t0 = now_ms(); Mst p = prim(g, start);  ms = now_ms() - t0;
    printf("  Prim     total %10.1f   %8ld heap pushes     %8.3f ms\n", p.total, p.ops, ms);
    t0 = now_ms(); Mst k = kruskal(g);      ms = now_ms() - t0;
    printf("  Kruskal  total %10.1f   %8ld edges examined  %8.3f ms\n", k.total, k.ops, ms);
    if (n <= 24)
        for (int i = 0; i < k.count; i++)
            printf("      %-16s - %-16s %8.1f\n", g->name[k.edges[i].u], g->name[k.edges[i].v], k.edges[i].w);

    printf("\n2. Courier tour (visit every point once, return to %s)\n", g->name[start]);
    printf("  %-22s %10s   %7s   %11s\n", "method", "length", "vs best", "time");
    double *d = graph_matrix(g);
    double ref = 0;
    Tour t;
    if (n <= HK_MAX) {
        t0 = now_ms(); t = tsp_held_karp(d, n); ms = now_ms() - t0;
        ref = t.cost;
        rotate(&t, start);
        print_tour(g, "Held-Karp (exact)", &t, 0, ms);
        tour_free(&t);
    }
    if (n <= BRUTE_MAX) {
        t0 = now_ms(); t = tsp_brute(d, n); ms = now_ms() - t0;
        rotate(&t, start);
        print_tour(g, "Brute force (exact)", &t, ref, ms);
        tour_free(&t);
    }
    t0 = now_ms(); t = tsp_nearest(d, n, start); ms = now_ms() - t0;
    print_tour(g, "Nearest neighbour", &t, ref, ms);
    t0 = now_ms(); tsp_two_opt(d, &t); ms = now_ms() - t0;
    print_tour(g, "  + 2-opt", &t, ref, ms);
    tour_free(&t);
    t0 = now_ms(); t = tsp_mst_approx(d, &p, n, start); ms = now_ms() - t0;
    print_tour(g, "MST preorder walk", &t, ref, ms);
    t0 = now_ms(); tsp_two_opt(d, &t); ms = now_ms() - t0;
    print_tour(g, "  + 2-opt", &t, ref, ms);
    tour_free(&t);
    printf("  Lower bound: every tour is longer than the MST (%.1f).\n", k.total);

    xfree(d); mst_free(&p); mst_free(&k); graph_free(g);
    MemStats s = mem_stats();
    printf("\n3. Dynamic memory\n");
    printf("  blocks allocated %zu, blocks freed %zu, bytes still in use %zu\n", s.allocs, s.frees, s.live_bytes);
    printf("  peak heap use %.2f MB, total requested %.2f MB\n", s.peak_bytes / 1048576.0, s.total_bytes / 1048576.0);
    return s.live_bytes == 0 && s.allocs == s.frees ? 0 : 2;
}

/* Mean over `runs` random instances for each n. One CSV row per n. */
static void bench(void) {
    static const int sizes[] = {5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 50, 100, 200, 500, 1000};
    printf("n,runs,prim_ms,kruskal_ms,brute_ms,heldkarp_ms,heldkarp_peak_mb,graph_mb,"
           "nn_ratio,nn2opt_ratio,mst_ratio,mst2opt_ratio,ratio_base\n");
    for (size_t si = 0; si < sizeof sizes / sizeof *sizes; si++) {
        int n = sizes[si], runs = n <= 16 ? 30 : n <= 200 ? 10 : 3;
        double prim_ms = 0, kru_ms = 0, brute_ms = 0, hk_ms = 0, hk_peak = 0, graph_mb = 0;
        double r_nn = 0, r_nn2 = 0, r_mst = 0, r_mst2 = 0, t0;
        for (int run = 0; run < runs; run++) {
            Graph *g = graph_random(n, 1000u * n + run);
            graph_mb += mem_stats().live_bytes / 1048576.0;
            double *d = graph_matrix(g);
            t0 = now_ms(); Mst p = prim(g, 0);  prim_ms += now_ms() - t0;
            t0 = now_ms(); Mst k = kruskal(g);  kru_ms  += now_ms() - t0;
            double base = k.total;              /* MST lower bound when n is large */
            if (n <= BRUTE_MAX) {
                t0 = now_ms(); Tour b = tsp_brute(d, n); brute_ms += now_ms() - t0;
                tour_free(&b);
            }
            if (n <= HK_MAX) {
                size_t before = mem_stats().live_bytes;
                mem_reset_peak();
                t0 = now_ms(); Tour h = tsp_held_karp(d, n); hk_ms += now_ms() - t0;
                hk_peak += (mem_stats().peak_bytes - before) / 1048576.0;
                base = h.cost;
                tour_free(&h);
            }
            Tour t = tsp_nearest(d, n, 0);          r_nn   += t.cost / base;
            tsp_two_opt(d, &t);                     r_nn2  += t.cost / base;
            tour_free(&t);
            t = tsp_mst_approx(d, &p, n, 0);        r_mst  += t.cost / base;
            tsp_two_opt(d, &t);                     r_mst2 += t.cost / base;
            tour_free(&t);
            xfree(d); mst_free(&p); mst_free(&k); graph_free(g);
        }
        printf("%d,%d,%.4f,%.4f,", n, runs, prim_ms / runs, kru_ms / runs);
        if (n <= BRUTE_MAX) printf("%.4f,", brute_ms / runs); else printf(",");
        if (n <= HK_MAX) printf("%.4f,%.3f,", hk_ms / runs, hk_peak / runs); else printf(",,");
        printf("%.3f,%.4f,%.4f,%.4f,%.4f,%s\n", graph_mb / runs, r_nn / runs, r_nn2 / runs,
               r_mst / runs, r_mst2 / runs, n <= HK_MAX ? "optimal" : "mst_lower_bound");
        fflush(stdout);
    }
}

int main(int argc, char **argv) {
    const char *file = NULL, *start_name = NULL;
    int random_n = 0;
    unsigned seed = 1;
    for (int i = 1; i < argc; i++) {
        if (!strcmp(argv[i], "--bench")) { bench(); return 0; }
        else if (!strcmp(argv[i], "--random") && i + 1 < argc) random_n = atoi(argv[++i]);
        else if (!strcmp(argv[i], "--seed") && i + 1 < argc) seed = (unsigned)atoi(argv[++i]);
        else if (!strcmp(argv[i], "--start") && i + 1 < argc) start_name = argv[++i];
        else if (argv[i][0] != '-') file = argv[i];
        else { file = NULL; random_n = 0; break; }
    }
    if (!file && (random_n < 2 || random_n > 5000)) {
        fprintf(stderr, "usage: lastmile FILE [--start NAME]\n"
                        "       lastmile --random N [--seed S]     (2 <= N <= 5000)\n"
                        "       lastmile --bench\n");
        return 1;
    }
    Graph *g = file ? graph_load(file) : graph_random(random_n, seed);
    if (!g) return 1;
    int start = 0;
    if (start_name && (start = graph_find(g, start_name)) < 0) {
        fprintf(stderr, "lastmile: no point named %s\n", start_name);
        graph_free(g);
        return 1;
    }
    return report(g, start);
}
