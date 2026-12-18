/* Weighted undirected graph.
 * Vertices live in arrays that grow with realloc (capacity doubles).
 * Each vertex has an adjacency linked list; each list node is one malloc.
 * A second dynamic array keeps every edge once, for Kruskal's algorithm. */
#include "lastmile.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

Graph *graph_new(void) { return xcalloc(1, sizeof(Graph)); }

int graph_add_vertex(Graph *g, const char *name, double x, double y) {
    if (g->n == g->vcap) {
        g->vcap = g->vcap ? g->vcap * 2 : 8;
        g->name = xrealloc(g->name, g->vcap * sizeof *g->name);
        g->x    = xrealloc(g->x,    g->vcap * sizeof *g->x);
        g->y    = xrealloc(g->y,    g->vcap * sizeof *g->y);
        g->adj  = xrealloc(g->adj,  g->vcap * sizeof *g->adj);
    }
    int v = g->n++;
    g->name[v] = xmalloc(strlen(name) + 1);
    strcpy(g->name[v], name);
    g->x[v] = x;
    g->y[v] = y;
    g->adj[v] = NULL;
    return v;
}

static void push_adj(Graph *g, int from, int to, double w) {
    AdjNode *node = xmalloc(sizeof *node);
    node->to = to;
    node->w = w;
    node->next = g->adj[from];      /* insert at the head: O(1) */
    g->adj[from] = node;
}

void graph_add_edge(Graph *g, int u, int v, double w) {
    if (g->m == g->ecap) {
        g->ecap = g->ecap ? g->ecap * 2 : 16;
        g->edges = xrealloc(g->edges, g->ecap * sizeof *g->edges);
    }
    g->edges[g->m++] = (Edge){u, v, w};
    push_adj(g, u, v, w);
    push_adj(g, v, u, w);
}

static double dist(const Graph *g, int a, int b, Metric metric) {
    if (metric == EUCLID) return hypot(g->x[a] - g->x[b], g->y[a] - g->y[b]);
    /* Haversine: great-circle distance in km between two (lat, lon) points */
    const double R = 6371.0, RAD = 3.14159265358979323846 / 180.0;
    double la1 = g->y[a] * RAD, la2 = g->y[b] * RAD;
    double dla = la2 - la1, dlo = (g->x[b] - g->x[a]) * RAD;
    double h = sin(dla / 2) * sin(dla / 2)
             + cos(la1) * cos(la2) * sin(dlo / 2) * sin(dlo / 2);
    return 2 * R * asin(sqrt(h));
}

void graph_complete(Graph *g, Metric metric) {
    for (int u = 0; u < g->n; u++)
        for (int v = u + 1; v < g->n; v++)
            graph_add_edge(g, u, v, dist(g, u, v, metric));
}

/* File format: one "metric haversine|euclid" line, then "name a b" lines.
 * For haversine a = latitude, b = longitude. For euclid a = x, b = y.
 * Lines that start with # are comments. */
Graph *graph_load(const char *path) {
    FILE *f = fopen(path, "r");
    if (!f) { perror(path); return NULL; }
    Graph *g = graph_new();
    Metric metric = EUCLID;
    char line[256], name[64], word[32];
    int lineno = 0, bad = 0;
    while (fgets(line, sizeof line, f)) {
        double a, b;
        lineno++;
        if (line[0] == '#' || line[strspn(line, " \t\r\n")] == '\0') continue;
        if (sscanf(line, "metric %31s", word) == 1) {
            metric = strcmp(word, "haversine") == 0 ? HAVERSINE : EUCLID;
        } else if (sscanf(line, "%63s %lf %lf", name, &a, &b) == 3) {
            if (metric == HAVERSINE) graph_add_vertex(g, name, b, a);
            else                     graph_add_vertex(g, name, a, b);
        } else {
            fprintf(stderr, "%s:%d: expected \"name number number\"\n", path, lineno);
            bad = 1;
        }
    }
    fclose(f);
    if (bad || g->n < 2) {
        if (!bad) fprintf(stderr, "%s: need at least 2 points\n", path);
        graph_free(g);
        return NULL;
    }
    graph_complete(g, metric);
    return g;
}

Graph *graph_random(int n, unsigned seed) {
    Graph *g = graph_new();
    char name[16];
    srand(seed);
    for (int i = 0; i < n; i++) {
        snprintf(name, sizeof name, "P%d", i);
        graph_add_vertex(g, name, rand() % 1000, rand() % 1000);
    }
    graph_complete(g, EUCLID);
    return g;
}

/* n*n distance matrix, d[i*n + j]. The TSP solvers need O(1) lookups. */
double *graph_matrix(const Graph *g) {
    int n = g->n;
    double *d = xcalloc((size_t)n * n, sizeof *d);
    for (int i = 0; i < g->m; i++) {
        Edge e = g->edges[i];
        d[e.u * n + e.v] = d[e.v * n + e.u] = e.w;
    }
    return d;
}

int graph_find(const Graph *g, const char *name) {
    for (int v = 0; v < g->n; v++)
        if (strcmp(g->name[v], name) == 0) return v;
    return -1;
}

void graph_free(Graph *g) {
    if (!g) return;
    for (int v = 0; v < g->n; v++) {
        for (AdjNode *p = g->adj[v], *next; p; p = next) {
            next = p->next;         /* read next before the node is freed */
            xfree(p);
        }
        xfree(g->name[v]);
    }
    xfree(g->name); xfree(g->x); xfree(g->y); xfree(g->adj); xfree(g->edges);
    xfree(g);
}
