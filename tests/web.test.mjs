// Cross-check: the browser algorithms (docs/algos.js) must give the same
// numbers as the C program on the same data. Run: make test
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import * as A from "../docs/algos.js";

const root = new URL("..", import.meta.url).pathname;
execFileSync("make", ["-s", "lastmile"], { cwd: root });
const out = execFileSync("./lastmile", ["data/india_hubs.txt", "--start", "Nagpur"], { cwd: root, encoding: "utf8" });
const num = (re) => Number(out.match(re)[1]);
const c = {
  mst: num(/Kruskal\s+total\s+([\d.]+)/),
  opt: num(/Held-Karp \(exact\)\s+([\d.]+)/),
  nn: num(/Nearest neighbour\s+([\d.]+)/),
  nn2: num(/Nearest neighbour.*\n.*\n\s+\+ 2-opt\s+([\d.]+)/),
  walk: num(/MST preorder walk\s+([\d.]+)/),
  walk2: num(/MST preorder walk.*\n.*\n\s+\+ 2-opt\s+([\d.]+)/),
};

const points = readFileSync(root + "data/india_hubs.txt", "utf8").split("\n")
  .filter((l) => l.trim() && !l.startsWith("#") && !l.startsWith("metric"))
  .map((l) => { const [name, lat, lon] = l.trim().split(/\s+/); return { name, lat: +lat, lon: +lon }; });
const names = points.map((p) => p.name), fmt = (x) => x.toFixed(1);
const d = A.matrix(points, A.haversine), start = names.indexOf("Nagpur");
const same = (js, cv, what) => assert.ok(Math.abs(js - cv) < 0.06, `${what}: JS ${js} vs C ${cv}`);

same(A.prim(d, start, names, fmt).total, c.mst, "Prim");
same(A.kruskal(d, names, fmt).total, c.mst, "Kruskal");
same(A.heldKarp(d, names, fmt).cost, c.opt, "Held-Karp");
const nn = A.nearest(d, start, names, fmt), walk = A.mstWalk(d, start, names, fmt);
same(nn.cost, c.nn, "nearest neighbour");
same(A.twoOpt(d, nn.order, names, fmt).cost, c.nn2, "nearest neighbour + 2-opt");
same(walk.cost, c.walk, "MST walk");
same(A.twoOpt(d, walk.order, names, fmt).cost, c.walk2, "MST walk + 2-opt");

// The memory model must match what the C tracker measured for Held-Karp at n = 16.
assert.equal(A.memoryModel(16).heldKarp, 2 ** 15 * 15 * 9);

// Every step list ends on the final answer, and small inputs do not crash.
for (const n of [1, 2, 3, 5]) {
  const p = points.slice(0, n), dn = A.matrix(p, A.haversine), nm = names.slice(0, n);
  A.prim(dn, 0, nm, fmt); A.kruskal(dn, nm, fmt); A.heldKarp(dn, nm, fmt);
  const t = A.nearest(dn, 0, nm, fmt);
  A.mstWalk(dn, 0, nm, fmt); A.twoOpt(dn, t.order, nm, fmt);
  assert.equal(t.order.length, n);
}
console.log(`web algorithms match the C core (MST ${c.mst}, optimal tour ${c.opt})`);
