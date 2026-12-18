// LastMile algorithms for the browser. Same logic as the C core in src/,
// but each function also records "steps" so the page can replay the work.
// tests/web.test.mjs checks these results against the C program.

export const HK_MAX = 16; // exact solver limit in the browser

export function haversine(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const la1 = a.lat * rad, la2 = b.lat * rad;
  const dla = la2 - la1, dlo = (b.lon - a.lon) * rad;
  const h = Math.sin(dla / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dlo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function matrix(points, metric) {
  return points.map((a) => points.map((b) => (a === b ? 0 : metric(a, b))));
}

export function tourCost(d, order) {
  let c = 0;
  for (let i = 0; i < order.length; i++) c += d[order[i]][order[(i + 1) % order.length]];
  return c;
}

const tourEdges = (order, closed = true) => {
  const e = [];
  for (let i = 0; i + 1 < order.length; i++) e.push([order[i], order[i + 1]]);
  if (closed && order.length > 2) e.push([order[order.length - 1], order[0]]);
  return e;
};

// ---- binary min-heap, the same sift-up / sift-down as src/heap.c ----
class Heap {
  a = [];
  push(it) {
    const a = this.a;
    let i = a.push(it) - 1;
    while (i > 0 && a[(i - 1) >> 1].key > a[i].key) {
      [a[(i - 1) >> 1], a[i]] = [a[i], a[(i - 1) >> 1]];
      i = (i - 1) >> 1;
    }
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      for (let i = 0; ;) {
        const l = 2 * i + 1, r = l + 1;
        let s = i;
        if (l < a.length && a[l].key < a[s].key) s = l;
        if (r < a.length && a[r].key < a[s].key) s = r;
        if (s === i) break;
        [a[s], a[i]] = [a[i], a[s]];
        i = s;
      }
    }
    return top;
  }
}

export const PSEUDO = {
  prim: [
    "put (0, start) in the priority queue",
    "while the queue is not empty:",
    "  take the cheapest entry (w, v)",
    "  if v is in the tree: skip it",
    "  add v and its edge to the tree",
    "  for each neighbour u not in the tree:",
    "    put (weight(v,u), u) in the queue",
  ],
  kruskal: [
    "sort all edges by weight",
    "make one set for each vertex",
    "for each edge (u, v), cheapest first:",
    "  if find(u) == find(v): skip (cycle)",
    "  else: add the edge, union(u, v)",
    "stop when the tree has n - 1 edges",
  ],
  nearest: [
    "current = depot",
    "while some stop is not visited:",
    "  measure every stop not visited",
    "  go to the nearest one",
    "return to the depot",
  ],
  mstwalk: [
    "build the minimum spanning tree",
    "walk the tree depth-first from the depot",
    "  first time at a stop: add it to the route",
    "  stop seen before: take a shortcut",
    "return to the depot",
  ],
  twoopt: [
    "repeat until no change helps:",
    "  for each pair of route edges (a-b, c-d):",
    "    if a-c + b-d is shorter than a-b + c-d:",
    "      reverse the part of the route from b to c",
  ],
  heldkarp: [
    "dp[{j}][j] = dist(depot, j)",
    "for set size k = 2 .. n-1:",
    "  for each set S of k stops, each j in S:",
    "    dp[S][j] = min over i of dp[S-{j}][i] + dist(i, j)",
    "answer = min over j of dp[all][j] + dist(j, depot)",
  ],
};

// names[i] is the label of vertex i; fmt formats a distance.
export function prim(d, start, names, fmt) {
  const n = d.length, inTree = Array(n).fill(false), edges = [], steps = [];
  const h = new Heap();
  let total = 0;
  const done = () => inTree.flatMap((t, i) => (t ? [i] : []));
  const ds = () => ({
    title: `Priority queue (${h.a.length} entries, cheapest first)`,
    items: h.a.filter((it) => it.from !== it.v).sort((x, y) => x.key - y.key).slice(0, 7)
      .map((it) => ({ text: `${names[it.from]} – ${names[it.v]}  ${fmt(it.key)}`, stale: inTree[it.v] })),
    more: Math.max(0, h.a.length - 7),
  });
  const snap = (line, msg, extra = {}) =>
    steps.push({ line, msg, tree: edges.map((e) => [e[0], e[1]]), done: done(), cost: total, ds: ds(), ...extra });

  h.push({ key: 0, v: start, from: start });
  snap(0, `Start at ${names[start]}. The tree is empty.`, { active: [start] });
  while (h.a.length && edges.length < n - 1) {
    const it = h.pop();
    if (inTree[it.v]) {
      snap(3, `${names[it.from]} – ${names[it.v]} leads to a stop that is already in the tree. Skip it.`, { reject: [it.from, it.v] });
      continue;
    }
    inTree[it.v] = true;
    if (it.from !== it.v) {
      edges.push([it.from, it.v, it.key]);
      total += it.key;
    }
    const cand = [];
    for (let u = 0; u < n; u++)
      if (u !== it.v && !inTree[u]) {
        h.push({ key: d[it.v][u], v: u, from: it.v });
        cand.push([it.v, u]);
      }
    snap(4, it.from === it.v
      ? `${names[start]} joins the tree. Its ${cand.length} edges go into the queue.`
      : `Cheapest edge that leaves the tree: ${names[it.from]} – ${names[it.v]} (${fmt(it.key)}). Add it.`,
      { active: [it.v], cand });
  }
  snap(1, `Done. ${edges.length} edges connect all ${n} stops. Total ${fmt(total)}.`);
  return { edges, total, steps };
}

export function kruskal(d, names, fmt) {
  const n = d.length, all = [], edges = [], steps = [];
  for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) all.push([u, v, d[u][v]]);
  all.sort((a, b) => a[2] - b[2]);
  const parent = [...Array(n).keys()], rank = Array(n).fill(0);
  const find = (v) => {
    while (parent[v] !== v) { parent[v] = parent[parent[v]]; v = parent[v]; }
    return v;
  };
  let total = 0, i = 0;
  const ds = (at) => ({
    title: `Sorted edges (${all.length}), next first`,
    items: all.slice(at, at + 7).map((e, k) => ({ text: `${names[e[0]]} – ${names[e[1]]}  ${fmt(e[2])}`, current: k === 0 })),
    more: Math.max(0, all.length - at - 7),
    sets: new Set(parent.map((_, v) => find(v))).size,
  });
  const done = () => [...new Set(edges.flatMap((e) => [e[0], e[1]]))];
  const snap = (line, msg, extra = {}) =>
    steps.push({ line, msg, tree: edges.map((e) => [e[0], e[1]]), done: done(), cost: total, ...extra });

  snap(0, `Sort all ${all.length} edges. Each stop is its own set.`, { ds: ds(0) });
  for (; i < all.length && edges.length < n - 1; i++) {
    const [u, v, w] = all[i];
    const a = find(u), b = find(v);
    if (a === b) {
      snap(3, `${names[u]} – ${names[v]} (${fmt(w)}): both ends are in the same set. It would close a cycle. Skip it.`, { reject: [u, v], ds: ds(i) });
      continue;
    }
    if (rank[a] < rank[b]) parent[a] = b;
    else { parent[b] = a; if (rank[a] === rank[b]) rank[a]++; }
    edges.push(all[i]);
    total += w;
    snap(4, `${names[u]} – ${names[v]} (${fmt(w)}): the ends are in different sets. Add it and join the sets.`, { active: [u, v], ds: ds(i) });
  }
  snap(5, `Done. ${edges.length} edges connect all ${n} stops. Total ${fmt(total)}.`, { ds: ds(i) });
  return { edges, total, steps, examined: i };
}

export function nearest(d, start, names, fmt) {
  const n = d.length, seen = Array(n).fill(false), order = [], steps = [];
  let cur = start, cost = 0;
  for (let k = 0; k < n; k++) {
    order.push(cur);
    seen[cur] = true;
    const cand = [];
    let next = -1;
    for (let v = 0; v < n; v++)
      if (!seen[v]) {
        cand.push([cur, v]);
        if (next < 0 || d[cur][v] < d[cur][next]) next = v;
      }
    const base = { tour: tourEdges(order, false), done: [...order], cost, active: [cur] };
    if (next < 0) break;
    steps.push({ ...base, line: 2, cand, msg: k === 0
      ? `Start at ${names[cur]}. Measure the ${cand.length} stops not visited.`
      : `At ${names[cur]}. Measure the ${cand.length} stops not visited.` });
    cost += d[cur][next];
    steps.push({ ...base, line: 3, tour: tourEdges([...order, next], false), cost, active: [next],
      msg: `Nearest is ${names[next]} (${fmt(d[cur][next])}). Go there.` });
    cur = next;
  }
  cost = tourCost(d, order);
  steps.push({ line: 4, tour: tourEdges(order), done: [...order], cost, active: [start],
    msg: `All stops visited. Return to ${names[start]} (${fmt(d[cur][start])}). Route length ${fmt(cost)}.` });
  return { order, cost, steps };
}

export function mstWalk(d, start, names, fmt) {
  const n = d.length, mst = prim(d, start, names, fmt);
  // Child lists and the stack mirror tsp_mst_approx() in src/tsp.c, so the
  // walk visits stops in the same order as the C program.
  const child = Array.from({ length: n }, () => []);
  for (const [u, v] of mst.edges) { child[u].unshift(v); child[v].unshift(u); }
  const tree = mst.edges.map((e) => [e[0], e[1]]);
  const seen = Array(n).fill(false), order = [], stack = [start], steps = [];
  steps.push({ line: 0, tree, done: [], cost: 0, tour: [], active: [start],
    msg: `Minimum spanning tree: ${fmt(mst.total)}. A route cannot be shorter than this.` });
  while (stack.length) {
    const v = stack.pop();
    if (seen[v]) continue;
    seen[v] = true;
    const prev = order[order.length - 1];
    order.push(v);
    for (const u of child[v]) if (!seen[u]) stack.push(u);
    if (prev === undefined) continue;
    const onTree = mst.edges.some(([a, b]) => (a === prev && b === v) || (a === v && b === prev));
    steps.push({ line: onTree ? 2 : 3, tree, tour: tourEdges(order, false), done: [...order], active: [v],
      cost: tourCost(d, order) - d[v][order[0]],
      msg: onTree
        ? `Follow the tree edge ${names[prev]} – ${names[v]}.`
        : `The tree walk would go back through stops already visited. Take the shortcut ${names[prev]} – ${names[v]} (${fmt(d[prev][v])}).` });
  }
  const cost = tourCost(d, order);
  steps.push({ line: 4, tree, tour: tourEdges(order), done: [...order], active: [start], cost,
    msg: `Return to ${names[start]}. Route length ${fmt(cost)}: at most 2 × the tree (${fmt(2 * mst.total)}).` });
  return { order, cost, steps, mstTotal: mst.total };
}

export function twoOpt(d, startOrder, names, fmt) {
  const n = startOrder.length, o = [...startOrder], steps = [];
  let improved = true, swaps = 0;
  steps.push({ line: 0, tour: tourEdges(o), done: [...o], cost: tourCost(d, o),
    msg: `Start from a route of ${fmt(tourCost(d, o))}. Look for two edges to exchange.` });
  while (improved) {
    improved = false;
    for (let i = 0; i < n - 1; i++)
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const a = o[i], b = o[i + 1], c = o[j], e = o[(j + 1) % n];
        const gain = d[a][b] + d[c][e] - d[a][c] - d[b][e];
        if (gain > 1e-9) {
          const before = tourEdges(o).filter(([p, q]) => !(p === a && q === b) && !(p === c && q === e)); // the two edges to remove are drawn dashed
          for (let lo = i + 1, hi = j; lo < hi; lo++, hi--) [o[lo], o[hi]] = [o[hi], o[lo]];
          improved = true;
          swaps++;
          steps.push({ line: 2, tour: before, cand: [[a, c], [b, e]], reject: [a, b], reject2: [c, e], done: [...o],
            cost: tourCost(d, o) + gain, active: [a, b, c, e],
            msg: `Exchange ${names[a]} – ${names[b]} and ${names[c]} – ${names[e]} for ${names[a]} – ${names[c]} and ${names[b]} – ${names[e]}. Saves ${fmt(gain)}.` });
          steps.push({ line: 3, tour: tourEdges(o), done: [...o], cost: tourCost(d, o),
            msg: `Route length is now ${fmt(tourCost(d, o))}.` });
        }
      }
  }
  const cost = tourCost(d, o);
  steps.push({ line: 0, tour: tourEdges(o), done: [...o], cost,
    msg: swaps ? `No exchange helps now. ${swaps} exchanges, route length ${fmt(cost)}.`
               : `No exchange makes this route shorter. Route length ${fmt(cost)}.` });
  return { order: o, cost, steps, swaps };
}

// Held-Karp. dp is one typed array of 2^(n-1) * (n-1) cells, like the
// single malloc in tsp_held_karp() in src/tsp.c. Vertex 0 is the depot.
export function heldKarp(d, names, fmt) {
  const n = d.length, steps = [];
  if (n > HK_MAX) return null;
  if (n < 3) {
    const order = [...Array(n).keys()];
    return { order, cost: tourCost(d, order), steps, states: 0 };
  }
  const m = n - 1, sets = 1 << m;
  const dp = new Float64Array(sets * m), par = new Uint8Array(sets * m);
  const bySize = Array(m + 1).fill(0);
  for (let S = 1; S < sets; S++) {
    let size = 0;
    for (let x = S; x; x &= x - 1) size++;
    for (let j = 0; j < m; j++) {
      if (!((S >> j) & 1)) continue;
      const prev = S ^ (1 << j);
      let best = Infinity, bestk = 0;
      if (prev === 0) best = d[0][j + 1];
      else
        for (let k = 0; k < m; k++)
          if ((prev >> k) & 1) {
            const c = dp[prev * m + k] + d[k + 1][j + 1];
            if (c < best) { best = c; bestk = k; }
          }
      dp[S * m + j] = best;
      par[S * m + j] = bestk;
      bySize[size]++;
    }
  }
  let S = sets - 1, last = 0, cost = Infinity;
  for (let j = 0; j < m; j++) {
    const c = dp[S * m + j] + d[j + 1][0];
    if (c < cost) { cost = c; last = j; }
  }
  const order = Array(n).fill(0);
  for (let pos = n - 1; pos >= 1; pos--) {
    order[pos] = last + 1;
    const k = par[S * m + last];
    S ^= 1 << last;
    last = k;
  }
  const states = sets * m / 2; // each vertex is in half of the sets
  let filled = 0;
  steps.push({ line: 0, tour: [], done: [0], cost: 0, active: [0],
    msg: `The solver fills ${states.toLocaleString("en-US")} table cells: one for each set of stops and each last stop in the set.` });
  for (let k = 1; k <= m; k++) {
    filled += bySize[k];
    steps.push({ line: k === 1 ? 0 : 3, tour: [], done: [0], cost: 0, hk: { k, m, filled, states },
      msg: k === 1 ? `Sets of 1 stop: ${bySize[1]} cells. Each one is the direct distance from the depot.`
        : `Sets of ${k} stops: ${bySize[k].toLocaleString("en-US")} cells. Each one reuses the answers for sets of ${k - 1}.` });
  }
  steps.push({ line: 4, tour: tourEdges(order), done: [...order], cost, active: [0],
    msg: `Shortest possible route: ${fmt(cost)}. The table checked every case without listing every route.` });
  return { order, cost, steps, states };
}

// Bytes the C core asks malloc for. Sizes follow the structs in src/lastmile.h
// on a 64-bit machine: AdjNode 24 bytes, Edge 16 bytes, double 8 bytes.
export function memoryModel(n) {
  const edges = (n * (n - 1)) / 2;
  let cap = 16;
  while (cap < edges) cap *= 2;
  return {
    adjacency: 2 * edges * 24,
    edgeArray: (edges ? cap : 0) * 16,
    matrix: n * n * 8,
    heldKarp: n >= 3 ? 2 ** (n - 1) * (n - 1) * 9 : 0,
  };
}
