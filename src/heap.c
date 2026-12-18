/* Binary min-heap in a dynamic array. Parent of i is (i-1)/2.
 * push and pop are O(log n). Prim's algorithm uses it as a priority queue. */
#include "lastmile.h"

static void swap(HeapItem *a, HeapItem *b) { HeapItem t = *a; *a = *b; *b = t; }

void heap_push(Heap *h, HeapItem it) {
    if (h->n == h->cap) {
        h->cap = h->cap ? h->cap * 2 : 16;
        h->a = xrealloc(h->a, h->cap * sizeof *h->a);
    }
    int i = h->n++;
    h->a[i] = it;
    while (i > 0 && h->a[(i - 1) / 2].key > h->a[i].key) {     /* sift up */
        swap(&h->a[(i - 1) / 2], &h->a[i]);
        i = (i - 1) / 2;
    }
}

HeapItem heap_pop(Heap *h) {
    HeapItem top = h->a[0];
    h->a[0] = h->a[--h->n];
    for (int i = 0;;) {                                          /* sift down */
        int l = 2 * i + 1, r = l + 1, s = i;
        if (l < h->n && h->a[l].key < h->a[s].key) s = l;
        if (r < h->n && h->a[r].key < h->a[s].key) s = r;
        if (s == i) break;
        swap(&h->a[s], &h->a[i]);
        i = s;
    }
    return top;
}

void heap_free(Heap *h) { xfree(h->a); h->a = NULL; h->n = h->cap = 0; }
