// LastMile visualiser: draws the stops, replays algorithm steps, fills the
// results table and the memory bars. All algorithm logic is in algos.js.
import * as A from "./algos.js";

const $ = (id) => document.getElementById(id);
const W = 1000, H = 700, MAX_STOPS = 40;

// 16 hubs: the same data as data/india_hubs.txt. LEFT: label side that avoids overlaps.
const LEFT = new Set(["Mumbai", "Ahmedabad", "Jaipur", "Bengaluru", "Kochi", "Bhopal", "Hyderabad"]);
const INDIA = [
  ["Delhi", 28.61, 77.21], ["Mumbai", 19.08, 72.88], ["Kolkata", 22.57, 88.36], ["Chennai", 13.08, 80.27],
  ["Bengaluru", 12.97, 77.59], ["Hyderabad", 17.39, 78.49], ["Ahmedabad", 23.02, 72.57], ["Pune", 18.52, 73.86],
  ["Jaipur", 26.91, 75.79], ["Lucknow", 26.85, 80.95], ["Bhopal", 23.26, 77.41], ["Nagpur", 21.15, 79.09],
  ["Patna", 25.59, 85.14], ["Guwahati", 26.14, 91.74], ["Bhubaneswar", 20.3, 85.82], ["Kochi", 9.93, 76.27],
].map(([name, lat, lon]) => ({ name, lat, lon, left: LEFT.has(name) }));

// Two coordinate systems. "india": latitude and longitude, great-circle km.
// "city": a flat 20 km x 14 km area, straight-line km.
const K = Math.cos((21 * Math.PI) / 180), S = 33, X0 = 500 - 82.2 * K * S, Y0 = 350 + 19.2 * S;
const MODES = {
  india: {
    toScreen: (p) => [X0 + p.lon * K * S, Y0 - p.lat * S],
    fromScreen: (x, y) => ({ lon: (x - X0) / (K * S), lat: (Y0 - y) / S }),
    metric: A.haversine,
    fmt: (x) => `${Math.round(x).toLocaleString("en-US")} km`,
  },
  city: {
    toScreen: (p) => [p.x * 50, p.y * 50],
    fromScreen: (x, y) => ({ x: x / 50, y: y / 50 }),
    metric: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    fmt: (x) => `${x.toFixed(1)} km`,
  },
};

const ABOUT = {
  prim: "Prim grows one tree from the depot. At each step it adds the cheapest edge that leaves the tree. A priority queue finds that edge.",
  kruskal: "Kruskal sorts every edge, then takes the cheapest edges first. A union-find structure rejects an edge that would close a cycle.",
  nearest: "The van always drives to the closest stop it has not visited. Fast and simple, but the last legs are often long.",
  mstwalk: "Build the spanning tree, then walk around it and skip stops already visited. The route is never more than 2 times the best one.",
  twoopt: "Take a finished route and exchange two edges when that makes it shorter. This removes every crossing.",
  heldkarp: "Dynamic programming finds the true shortest route. It stores one answer for each set of stops, so memory doubles with each stop.",
};
const TOUR_ALGOS = new Set(["nearest", "mstwalk", "twoopt", "heldkarp"]);

const state = {
  mode: "india", points: [], depot: 0, algo: "kruskal", base: "nearest",
  steps: [], at: 0, timer: null, speed: 700, d: [], names: [], res: {},
};
const mode = () => MODES[state.mode];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- data ----------
function loadSet(name) {
  state.mode = name;
  if (name === "india") {
    state.points = INDIA.map((p) => ({ ...p }));
    state.depot = 11; // Nagpur, near the centre
  } else {
    state.points = Array.from({ length: 12 }, (_, i) => ({
      name: `S${i + 1}`, x: 1.5 + Math.random() * 17, y: 1.5 + Math.random() * 11,
    }));
    state.depot = 0;
  }
  changed();
}

// The algorithms treat vertex 0 as the depot, so put the depot first.
function ordered() {
  const p = state.points;
  return p.length ? [p[state.depot], ...p.filter((_, i) => i !== state.depot)] : [];
}

function changed() {
  stop();
  const pts = ordered(), fmt = mode().fmt;
  state.pts = pts;
  state.names = pts.map((p) => p.name);
  state.d = A.matrix(pts, mode().metric);
  const { d, names } = state, n = pts.length, r = {};
  if (n >= 2) {
    r.prim = A.prim(d, 0, names, fmt);
    r.kruskal = A.kruskal(d, names, fmt);
    r.nearest = A.nearest(d, 0, names, fmt);
    r.mstwalk = A.mstWalk(d, 0, names, fmt);
    r.nearest2 = A.twoOpt(d, r.nearest.order, names, fmt);
    r.mstwalk2 = A.twoOpt(d, r.mstwalk.order, names, fmt);
    r.heldkarp = A.heldKarp(d, names, fmt);
  }
  state.res = r;
  setAlgo(state.algo, false);
  drawScore();
  drawIntro();
  $("mem-n").value = Math.min(30, Math.max(4, n));
  drawMemory();
  $("undo").disabled = $("clear").disabled = n === 0;
}

// ---------- algorithm + playback ----------
function setAlgo(algo, autoplay = true) {
  stop();
  if (algo === "nearest" || algo === "mstwalk") state.base = algo;
  state.algo = algo;
  const r = state.res;
  const run = algo === "twoopt" ? r[state.base + "2"] : r[algo];
  state.steps = run ? run.steps : [];
  for (const b of document.querySelectorAll(".sign")) {
    b.setAttribute("aria-pressed", b.dataset.algo === algo);
    if (b.dataset.algo === "heldkarp") b.disabled = state.points.length > A.HK_MAX;
  }
  let about = ABOUT[algo];
  if (algo === "twoopt") about += ` Start route: ${state.base === "nearest" ? "nearest neighbour" : "tree walk"}.`;
  if (algo === "heldkarp" && !run && state.points.length > A.HK_MAX)
    about = `Held-Karp runs here for up to ${A.HK_MAX} stops. At ${state.points.length} stops the table is too large for a web page.`;
  $("algo-about").textContent = about;
  $("pseudo").innerHTML = A.PSEUDO[algo].map((l) => `<li>${l}</li>`).join("");
  $("tally-label").textContent = TOUR_ALGOS.has(algo) ? "Route length" : "Tree length";
  $("scrub").max = Math.max(0, state.steps.length - 1);
  show(autoplay && !reducedMotion ? 0 : state.steps.length - 1);
  if (autoplay && !reducedMotion) play();
}

function show(i) {
  state.at = Math.max(0, Math.min(i, state.steps.length - 1));
  const step = state.steps[state.at] || {};
  $("scrub").value = state.at;
  $("step-count").textContent = state.steps.length ? `Step ${state.at + 1} of ${state.steps.length}` : "";
  $("narration").textContent = step.msg || (state.points.length < 2 ? "Add at least 2 stops to run an algorithm." : "");
  $("tally").textContent = step.cost !== undefined ? mode().fmt(step.cost) : "";
  [...$("pseudo").children].forEach((li, k) => li.classList.toggle("now", k === step.line));
  drawDs(step);
  drawMap(step);
  $("back").disabled = state.at === 0;
  $("fwd").disabled = state.at >= state.steps.length - 1;
}

function play() {
  if (state.at >= state.steps.length - 1) show(0);
  $("play").textContent = "Pause";
  const tick = () => {
    if (state.at >= state.steps.length - 1) return stop();
    show(state.at + 1);
    state.timer = setTimeout(tick, state.speed);
  };
  state.timer = setTimeout(tick, state.speed);
}
function stop() {
  clearTimeout(state.timer);
  state.timer = null;
  $("play").textContent = "Play";
}

// ---------- drawing ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function drawMap(step) {
  const pts = state.pts || [], n = pts.length, xy = pts.map(mode().toScreen), fmt = mode().fmt;
  const line = (cls, [u, v]) => `<line class="${cls}" x1="${xy[u][0].toFixed(1)}" y1="${xy[u][1].toFixed(1)}" x2="${xy[v][0].toFixed(1)}" y2="${xy[v][1].toFixed(1)}"/>`;
  let s = `<defs><pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#C3CDD2" stroke-width="1" opacity=".6"/></pattern></defs><rect width="${W}" height="${H}" fill="url(#grid)"/>`;
  if (!n) s += `<text class="empty" x="500" y="350" text-anchor="middle">Click here to add the first stop</text>`;
  if (n <= 20) for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) s += line("all", [u, v]);

  const tour = step.tour || [], tree = step.tree || [], hasTour = TOUR_ALGOS.has(state.algo);
  for (const e of tree) s += line(hasTour ? "tree under" : "tree", e);
  for (const e of step.cand || []) s += line(state.algo === "twoopt" ? "cand strong" : "cand", e);
  for (const e of tour) s += line("tour", e);
  for (const e of [step.reject, step.reject2]) if (e) s += line("reject", e);

  if (n <= 18)
    for (const [u, v] of hasTour ? tour : tree) {
      // Put the number beside the middle of the edge, not on top of it.
      const dx = xy[v][0] - xy[u][0], dy = xy[v][1] - xy[u][1], len = Math.hypot(dx, dy) || 1;
      const sign = dx * dy > 0 ? 1 : -1; // always towards the upper side
      const mx = (xy[u][0] + xy[v][0]) / 2 + sign * (dy / len) * 14, my = (xy[u][1] + xy[v][1]) / 2 - sign * (dx / len) * 14;
      s += `<text class="wt" x="${mx.toFixed(1)}" y="${(my + 5).toFixed(1)}" text-anchor="middle">${esc(fmt(state.d[u][v]).replace(" km", ""))}</text>`;
    }

  const done = new Set(step.done || []), active = new Set(step.active || []);
  const cx = xy.reduce((a, q) => a + q[0], 0) / (n || 1); // labels point away from the middle
  pts.forEach((p, i) => {
    const [x, y] = xy[i], cls = ["stop"];
    if (done.has(i)) cls.push(hasTour ? "on-tour" : "in-tree");
    if (active.has(i)) cls.push("active");
    const k = i === 0 ? 1.8 : 1.35, left = p.left ?? x < cx;
    s += `<g class="${cls.join(" ")}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(p.name)}${i === 0 ? ", the depot" : ": make this the depot"}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">`
       + `<circle class="ring" r="${14 * k}"/><g transform="scale(${k})"><path class="body" d="M-7,9 V-2 A7,7 0 0 1 7,-2 V9 Z"/><path class="cap" d="M-7,-2 A7,7 0 0 1 7,-2 Z"/></g>`
       + `<text class="name" x="${left ? -11 * k : 11 * k}" y="7" text-anchor="${left ? "end" : "start"}">${esc(p.name)}</text>`
       + (i === 0 ? `<text class="depot-flag" x="0" y="${-13 * k}" text-anchor="middle">Depot</text>` : "")
       + `</g>`;
  });
  $("map").innerHTML = s;
}

function drawDs(step) {
  const ds = step.ds, el = $("ds");
  let title = "Data structure", html = "";
  if (ds) {
    title = ds.title;
    html = ds.items.map((it) => `<li class="${it.current ? "current" : it.stale ? "stale" : ""}">${esc(it.text)}</li>`).join("");
    if (ds.more) html += `<li class="meta">and ${ds.more} more</li>`;
    if (ds.sets) html += `<li class="meta">Union-find: ${ds.sets} separate set${ds.sets > 1 ? "s" : ""}</li>`;
  } else if (step.hk) {
    title = "Dynamic programming table";
    html = `<li class="meta">${step.hk.filled.toLocaleString("en-US")} of ${step.hk.states.toLocaleString("en-US")} cells filled`
         + `<span class="meter"><b style="width:${(100 * step.hk.filled / step.hk.states).toFixed(1)}%"></b></span></li>`;
  } else if (step.tour) {
    title = "Route so far";
    const order = step.done || [];
    html = `<li class="meta">${order.length} of ${state.names.length} stops visited</li>`
         + order.slice(-7).map((v, k, a) => `<li class="${k === a.length - 1 ? "current" : ""}">${esc(state.names[v])}</li>`).join("");
  }
  $("ds-title").textContent = title;
  el.innerHTML = html;
}

function drawScore() {
  const r = state.res, fmt = mode().fmt, n = state.points.length, body = $("score-body");
  if (n < 3) { body.innerHTML = `<tr><td colspan="5">Add at least 3 stops to compare the methods.</td></tr>`; return; }
  const rows = [
    ["Minimum spanning tree", "Lower bound. It is not a route.", r.kruskal.total, "kruskal", "bound"],
    ["Nearest neighbour", "Greedy route", r.nearest.cost, "nearest"],
    ["Nearest neighbour, then 2-opt", `${r.nearest2.swaps} exchanges`, r.nearest2.cost, "twoopt:nearest"],
    ["Tree walk", "At most 2 times the best route", r.mstwalk.cost, "mstwalk"],
    ["Tree walk, then 2-opt", `${r.mstwalk2.swaps} exchanges`, r.mstwalk2.cost, "twoopt:mstwalk"],
  ];
  if (r.heldkarp) rows.push(["Held-Karp", "Exact: the shortest possible route", r.heldkarp.cost, "heldkarp"]);
  const routes = rows.filter((x) => x[4] !== "bound").map((x) => x[2]);
  const best = Math.min(...routes), worst = Math.max(...routes);
  body.innerHTML = rows.map(([name, sub, cost, key, kind]) => {
    const gap = kind ? "" : cost - best < 1e-6 ? "best" : `+${(100 * (cost / best - 1)).toFixed(1)}%`;
    return `<tr class="${kind || ""}${gap === "best" ? " best" : ""}"><th scope="row">${name}<small>${sub}</small></th>`
      + `<td class="num">${fmt(cost)}</td><td class="num">${gap}</td>`
      + `<td class="bar"><span style="width:${(100 * cost / worst).toFixed(1)}%"></span></td>`
      + `<td class="act"><button type="button" data-show="${key}" aria-label="Show ${name} on the map">Show</button></td></tr>`;
  }).join("") + (r.heldkarp ? "" :
    `<tr><td colspan="5">Held-Karp did not run: it is limited to ${A.HK_MAX} stops here. "Best" means the best route that a heuristic found.</td></tr>`);
}

function drawIntro() {
  const n = state.points.length;
  $("n-stops").textContent = n;
  let routes = n ? 1n : 0n;
  for (let k = 2n; k < BigInt(Math.max(n, 1)); k++) routes *= k; // (n-1)!
  if (n > 2) routes /= 2n; // each round trip has two directions
  const digits = routes.toString();
  $("n-routes").innerHTML = digits.length <= 15 ? routes.toLocaleString("en-US")
    : `about ${digits[0]}.${digits.slice(1, 3)} × 10<sup>${digits.length - 1}</sup>`;
}

const bytes = (b) => {
  const units = ["bytes", "KB", "MB", "GB", "TB"];
  let u = 0;
  while (b >= 1024 && u < units.length - 1) { b /= 1024; u++; }
  return `${u ? b.toFixed(b < 10 ? 2 : 1) : b} ${units[u]}`;
};

function drawMemory() {
  const n = +$("mem-n").value, m = A.memoryModel(n);
  $("mem-out").textContent = n;
  const rows = [
    ["Adjacency lists", "n(n-1) nodes × 24 bytes", m.adjacency],
    ["Edge array", "grows by realloc, 16 bytes each", m.edgeArray],
    ["Distance matrix", "n × n doubles", m.matrix],
    ["Held-Karp table", "2^(n-1) × (n-1) × 9 bytes", m.heldKarp],
  ];
  // Log scale: one bar step is a factor of 2. Full width = 256 GB.
  const width = (b) => (b <= 1 ? 0 : (100 * Math.log2(b)) / 38);
  $("mem-bars").innerHTML = rows.map(([name, how, b]) =>
    `<dt>${name}<code>${how}</code></dt><dd class="val">${bytes(b)}</dd><dd class="track"><b class="${b > 2 ** 30 ? "hot" : ""}" style="width:${width(b).toFixed(1)}%"></b></dd>`).join("");
  $("mem-note").textContent = `The bars use a log scale: each equal step to the right is 2 times more memory. `
    + (m.heldKarp > 2 ** 30
      ? `At ${n} stops the exact table does not fit in the memory of a normal laptop. The heuristics still need less than 1 MB.`
      : `Add one stop and the Held-Karp table doubles. The other three grow with n².`);
}

// ---------- events ----------
$("map").addEventListener("click", (ev) => {
  const g = ev.target.closest(".stop");
  if (g) return setDepot(+g.dataset.i);
  if (state.points.length >= MAX_STOPS) { $("map-hint").textContent = `The map holds ${MAX_STOPS} stops at most.`; return; }
  const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform($("map").getScreenCTM().inverse());
  let k = state.points.length + 1;
  while (state.points.some((p) => p.name === `S${k}`)) k++;
  state.points.push({ name: `S${k}`, ...mode().fromScreen(pt.x, pt.y) });
  changed();
});
$("map").addEventListener("keydown", (ev) => {
  const g = ev.target.closest(".stop");
  if (g && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); setDepot(+g.dataset.i); }
});
function setDepot(orderedIndex) {
  if (orderedIndex === 0) return;
  state.depot = state.points.indexOf(state.pts[orderedIndex]);
  changed();
}

document.querySelectorAll("[data-set]").forEach((b) => b.addEventListener("click", () => loadSet(b.dataset.set)));
$("undo").addEventListener("click", () => {
  const gone = state.points.length - 1;
  state.points.pop();
  if (state.depot >= gone) state.depot = 0;
  changed();
});
$("clear").addEventListener("click", () => { state.points = []; state.depot = 0; changed(); });
document.querySelectorAll(".sign").forEach((b) => b.addEventListener("click", () => setAlgo(b.dataset.algo)));
$("play").addEventListener("click", () => (state.timer ? stop() : play()));
$("back").addEventListener("click", () => { stop(); show(state.at - 1); });
$("fwd").addEventListener("click", () => { stop(); show(state.at + 1); });
$("scrub").addEventListener("input", (ev) => { stop(); show(+ev.target.value); });
$("speed").addEventListener("change", (ev) => { state.speed = +ev.target.value; });
$("mem-n").addEventListener("input", drawMemory);
$("score-body").addEventListener("click", (ev) => {
  const key = ev.target.dataset.show;
  if (!key) return;
  const [algo, base] = key.split(":");
  if (base) state.base = base;
  setAlgo(algo, false);
  $("map").scrollIntoView({ block: "center" });
});

loadSet("india");
if (!reducedMotion) setAlgo("kruskal"); // one play-through on load
