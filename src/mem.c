/* Tracked dynamic memory.
 * Every block has a small header that stores its size. With the header,
 * xfree() knows how many bytes to subtract, so the program can report the
 * live and peak heap use and prove that it frees everything (no leaks). */
#include "lastmile.h"
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define HDR sizeof(max_align_t)     /* keeps the user block aligned */

static MemStats st;

static void die(size_t n) {
    fprintf(stderr, "lastmile: out of memory (asked for %zu bytes)\n", n);
    exit(1);
}

static void *track(size_t *raw, size_t n) {
    *raw = n;
    st.allocs++;
    st.live_bytes += n;
    st.total_bytes += n;
    if (st.live_bytes > st.peak_bytes) st.peak_bytes = st.live_bytes;
    return (char *)raw + HDR;
}

void *xmalloc(size_t n) {
    size_t *raw = malloc(HDR + n);
    if (!raw) die(n);
    return track(raw, n);
}

void *xcalloc(size_t count, size_t size) {
    if (size && count > (SIZE_MAX - HDR) / size) die(SIZE_MAX);   /* overflow */
    void *p = xmalloc(count * size);
    memset(p, 0, count * size);
    return p;
}

void *xrealloc(void *p, size_t n) {
    if (!p) return xmalloc(n);
    size_t *raw = (size_t *)((char *)p - HDR);
    size_t old = *raw;
    raw = realloc(raw, HDR + n);
    if (!raw) die(n);
    st.live_bytes -= old;           /* the same block, with a new size */
    st.allocs--;
    return track(raw, n);
}

void xfree(void *p) {
    if (!p) return;
    size_t *raw = (size_t *)((char *)p - HDR);
    st.live_bytes -= *raw;
    st.frees++;
    free(raw);
}

MemStats mem_stats(void) { return st; }
void mem_reset_peak(void) { st.peak_bytes = st.live_bytes; }
