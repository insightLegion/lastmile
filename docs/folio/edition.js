const edition = {
  "margins": [
    58,
    554
  ],
  "cover": {
    "title": "LastMile: Courier Route Optimisation with Spanning Trees and the Travelling Salesman Problem",
    "authors": "Aritra Ghosh, Kaustab Ray Pradhan, Biswarup Bhattacharjee, Trideep Sasmal (Maulana Abul Kalam Azad University of Technology, West Bengal)",
    "source": "Course project · Data Structures and Algorithms",
    "page": 1,
    "from": 188,
    "to": 423,
    "question": "Is the nearest hub always the best next stop?",
    "context": "A minimum spanning tree connects the 16 hubs with 5,815.8 km, and each tour is longer than the tree.",
    "answer": "No. The optimal tour is 7,429.8 km, and the nearest neighbour route is 31.4% longer.",
    "abstract": "A courier van must visit each delivery point one time and then return to the depot. The order of the visits decides the cost of the trip. This paper explains the problem from the basics and builds a full solution. We model the delivery points as a weighted graph. We store the graph in memory that the program allocates at run time. We then study two families of algorithms. Prim’s and Kruskal’s algorithms find the minimum spanning tree (MST), which is the cheapest network that connects all points. Five solvers attack the travelling salesman problem (TSP), which is the true route problem: brute force, Held-Karp dynamic programming, nearest neighbour, an MST-based walk, and 2-opt local search. We implement all of them in about 750 lines of C and in a web visualiser. On 16 Indian courier hubs, the nearest neighbour route is 31.4% longer than the optimal route of 7,430 km. The MST walk followed by 2-opt finds the optimal route. On random instances with up to 20 points, 2-opt keeps both heuristics within 4% of the optimum. The exact solver needs 85.5 MB of memory at 20 points, and its memory doubles with each new point.",
    "story": [
      {
        "title": "Is the nearest hub always the best next stop?",
        "text": "One van leaves Nagpur, visits 15 other hubs one time each, and returns. There are 653,837,184,000 different round trips. A simple rule is to go to the nearest hub that the van has not visited. That route is 9,760.3 km, and it leaves Guwahati for the end."
      },
      {
        "title": "First connect the hubs with the cheapest tree.",
        "text": "Prim’s and Kruskal’s algorithms find the minimum spanning tree: 15 edges and 5,815.8 km. A van cannot drive a tree as a round trip. But each tour is longer than the tree <span class=\"nw\">(Claim §4.2)</span>. And a walk around the tree gives a tour of at most two times the optimum, if the distances obey the triangle inequality <span class=\"nw\">(Claim §4.6)</span>."
      },
      {
        "title": "No. That route is 31.4% longer than the best one.",
        "text": "Held-Karp dynamic programming finds the optimal route of 7,429.8 km. The walk around the tree, followed by the 2-opt repair step, finds the same route. The exact solver needs 85.5 MB of memory at 20 points, and its memory doubles with each new point."
      }
    ]
  },
  "groups": [
    [
      0,
      "Prelude"
    ],
    [
      1,
      "The problem"
    ],
    [
      3,
      "Trees"
    ],
    [
      6,
      "Tours"
    ],
    [
      10,
      "Memory"
    ],
    [
      12,
      "Results"
    ]
  ],
  "scenes": [
    {
      "key": "problem",
      "page": 1,
      "from": 696,
      "toPage": 2,
      "to": 356,
      "layout": "lede",
      "label": "The problem",
      "location": "§1.1–1.2 · The problem",
      "takeaway": "With n points there are (n − 1)!/2 different round trips.",
      "title": "One van, 16 hubs, 653 billion round trips",
      "intro": "A courier van leaves the depot, visits each address, and returns. Fuel, time and driver pay all increase with the distance. The company wants the shortest round trip.",
      "answer": "<p>The difficulty is the number of candidates. With $n$ points, the van can visit the other $n-1$ points in $(n-1)!$ orders. Each round trip appears two times in that count, one time in each direction. The number of different round trips is thus</p><div class=\"show\">$$\\frac{(n-1)!}{2}.$$</div><p>For $n=16$ this is 653,837,184,000. A computer cannot examine each trip when $n$ becomes large.</p><p>The paper keeps two questions apart. The minimum spanning tree is the cheapest set of roads that connects all points. The travelling salesman problem asks for the shortest round trip through all points. A tree has dead ends, so a van cannot drive it as a round trip. But the tree is still useful. <span class=\"key\">It gives a lower bound for the route and a method to build a good route.</span> The paper proves both facts. It then measures five route solvers on 16 Indian courier hubs.</p>",
      "aside": {
        "after": "examine each trip when $n$ becomes large.",
        "ask": "How many round trips do five points have?",
        "body": "The van can visit the other four points in $4!=24$ orders. Each round trip appears two times, so there are $24/2=12$ different round trips."
      }
    },
    {
      "key": "graph",
      "page": 2,
      "from": 551,
      "toPage": 4,
      "to": 77,
      "label": "The model",
      "location": "§2 · Background",
      "takeaway": "Delivery points are vertices, roads are weighted edges, and each pair of points has an edge.",
      "title": "The model is a complete weighted graph",
      "intro": "To compute a route, the program needs a model. A graph $G=(V,E)$ has a set of vertices $V$ and a set of edges $E$. An edge joins two vertices. Here a vertex is a delivery point and an edge is a road between two points.",
      "answer": "<p>The graph has three properties. It is undirected: a road from $u$ to $v$ is also a road from $v$ to $u$. It is weighted: each edge $(u,v)$ has a weight $w(u,v)$, the distance in kilometres. It is complete: each pair of points has an edge. We write $n$ for the number of vertices and $m$ for the number of edges. A complete graph has</p><div class=\"show\">$$m=\\frac{n(n-1)}{2}$$</div><p>edges. The 16 hubs of the case study give 120 edges.</p><p>Two ways to store a graph are common. An adjacency matrix is an $n\\times n$ table of weights. It needs $O(n^2)$ memory and finds the weight of a pair in $O(1)$. An adjacency list keeps one linked list of neighbours for each vertex. It needs $O(n+m)$ memory. LastMile uses both. The tree algorithms use the adjacency list and an edge array. The route solvers use a distance matrix, because they look up the weight of a pair of vertices many times.</p><p>The number of delivery points is not known when we compile the program. The user supplies it in a file. Thus the program must request memory at run time. We return to this after the algorithms.</p>"
    },
    {
      "key": "cut",
      "page": 4,
      "from": 130,
      "to": 436,
      "label": "Cut property",
      "location": "§3.1–3.2 · Cut property",
      "takeaway": "The cheapest edge across a cut belongs to a minimum spanning tree.",
      "title": "Why can a greedy algorithm take the cheapest edge?",
      "symbols": {
        "S": "One of the two groups of the cut.",
        "e": "The cheapest edge across the cut.",
        "f": "A second edge of the cycle that crosses the cut.",
        "T": "A minimum spanning tree without the edge e."
      },
      "intro": "We start with the easier question. A spanning tree of a connected graph is a tree that contains all $n$ vertices and uses $n-1$ edges of the graph. The minimum spanning tree (MST) is the spanning tree with the smallest total weight. For a courier company, it is the cheapest set of trunk routes that lets parcels travel between all hubs.",
      "answer": "<p>Both algorithms in the paper are greedy: at each step they take the cheapest edge that is safe. One fact explains why this is correct. A cut divides the vertices into two groups, $S$ and $V\\setminus S$. An edge crosses the cut if its ends are in different groups.</p><div class=\"statement\"><p><button class=\"cite lead\" data-result=\"cut\">Cut property</button><b class=\"lead\">.</b> For any cut, the cheapest edge that crosses the cut belongs to a minimum spanning tree.</p></div><p><i>Proof sketch.</i> Let $e$ be the cheapest edge across the cut. Assume a minimum spanning tree $T$ does not contain $e$. Add $e$ to $T$. This creates one cycle. The cycle must cross the cut a second time, through some edge $f$. Remove $f$. The result is again a spanning tree. Its weight is not larger than the weight of $T$, because $w(e)\\le w(f)$. Thus a minimum spanning tree with $e$ exists.<span class=\"qed\">$\\square$</span></p><p>Prim’s algorithm and Kruskal’s algorithm both take the cheapest safe edge at each step. They differ in how they find it.</p>"
    },
    {
      "key": "prim",
      "page": 4,
      "from": 447,
      "toPage": 5,
      "to": 440,
      "label": "Prim",
      "location": "§3.3–3.4 · Prim’s algorithm",
      "takeaway": "Prim adds the cheapest edge that leaves the tree, with a binary heap as the priority queue.",
      "title": "Prim’s algorithm grows one tree",
      "intro": "Prim’s algorithm [2] grows one tree from a start vertex. The cut is always “tree vertices against all other vertices”. At each step the algorithm adds the cheapest edge that leaves the tree.",
      "answer": "<p>A priority queue supplies that edge. LastMile uses a binary min-heap: a complete binary tree in an array, with the minimum at index 0. Insertion and removal of the minimum cost $O(\\log n)$.</p><ol class=\"steps\"><li>Put the start vertex in the queue with weight 0.</li><li>Take the cheapest entry $(w,v)$ from the queue. If $v$ is in the tree, the entry is old. Ignore it.</li><li>If not, add $v$ and its edge to the tree. Put each neighbour of $v$ that is not in the tree in the queue.</li><li>Repeat until the tree has $n-1$ edges or the queue is empty.</li></ol><p>The paper traces the algorithm on a graph with five vertices, A to E, and seven edges. From A, the tree takes A–C (2), C–B (1), B–D (5) and D–E (2). The entry A–B (4) leaves the queue when B is in the tree, so the algorithm ignores it. The tree weight is 10.</p><p>Each edge enters the queue at most two times, and each queue operation costs $O(\\log m)$. The total is $O(m\\log m)$, which is the same as $O(m\\log n)$ because $m\\le n^2$.</p>"
    },
    {
      "key": "kruskal",
      "page": 5,
      "from": 467,
      "toPage": 6,
      "to": 450,
      "label": "Kruskal",
      "location": "§3.5–3.6 · Kruskal’s algorithm",
      "takeaway": "Kruskal sorts the edges and uses union-find to reject an edge that would close a cycle.",
      "title": "Kruskal’s algorithm merges many small trees",
      "intro": "Kruskal’s algorithm [1] looks at the whole graph. It sorts the edges and takes them from cheapest to most expensive. It rejects an edge if the two ends are already connected, because that edge would close a cycle.",
      "answer": "<p>A union-find structure makes this test fast. It keeps one set for each small tree. The operation <code style=\"font:.86em var(--mono)\">find(v)</code> returns the representative of the set that contains $v$, and <code style=\"font:.86em var(--mono)\">union(a, b)</code> merges two sets. If <code style=\"font:.86em var(--mono)\">find(u) == find(v)</code>, the edge $(u,v)$ would close a cycle. With path compression and union by rank, a sequence of operations costs almost constant time per operation [8].</p><p>The sort costs $O(m\\log m)$ and dominates. Both algorithms give the same total weight. Kruskal also works on a graph that is not connected: it then gives a spanning forest.</p>"
    },
    {
      "key": "lower",
      "page": 6,
      "from": 491,
      "toPage": 7,
      "to": 94,
      "label": "Lower bound",
      "location": "§4.1–4.2 · Lower bound",
      "takeaway": "Remove one edge from the best tour: the result is a spanning tree, so the MST is lighter.",
      "title": "Each tour is longer than the tree",
      "intro": "The second question is the true route problem. Given a complete weighted graph, find the cycle of minimum total weight that visits each vertex exactly one time. Such a cycle is a tour. We write $\\mathrm{OPT}$ for the weight of the best tour.",
      "answer": "<p>The decision version of the problem is NP-complete [7]. No algorithm is known that always finds the best tour in polynomial time. The practical choices are an exact algorithm, which is correct but slow for large $n$, and a heuristic, which is fast but can return a longer tour.</p><p>How good is a heuristic tour when the optimum is not known? The minimum spanning tree gives a measure.</p><div class=\"statement\"><p><button class=\"cite lead\" data-result=\"lb\">Claim §4.2</button> <span class=\"name\">(MST lower bound)</span><b class=\"lead\">.</b> For any graph with positive weights, $w(\\mathrm{MST})\\lt\\mathrm{OPT}$.</p></div><p><i>Proof.</i> Take the optimal tour and remove one edge. The result is a path through all vertices. A path is a spanning tree. The MST is the cheapest spanning tree, so</p><div class=\"show\">$$w(\\mathrm{MST})\\le w(\\mathrm{path})\\lt\\mathrm{OPT}.$$</div><p>The last step is strict because the removed edge has a positive weight.<span class=\"qed\">$\\square$</span></p><p>The bound is useful when $n$ is too large for an exact solver.</p>",
      "aside": {
        "after": "too large for an exact solver.",
        "ask": "How does the bound judge a tour?",
        "body": "If a heuristic tour is 1.25 times the MST, then it is at most 25% longer than the best tour. The true gap to the optimum is smaller than this value shows."
      }
    },
    {
      "key": "exact",
      "page": 7,
      "from": 105,
      "to": 494,
      "label": "Exact solvers",
      "location": "§4.3–4.4 · Held-Karp",
      "takeaway": "Held-Karp stores one number for each pair (visited set, last point): time O(2ⁿn²), memory O(2ⁿn).",
      "title": "The exact solver stores sub-problems, not whole trips",
      "symbols": {
        "S": "The set of points that the van has visited.",
        "j": "The point where the van is now.",
        "k": "The point that the van visited immediately before j."
      },
      "intro": "The simplest exact method is brute force. Keep vertex 0 as the start, generate each order of the other $n-1$ vertices, and keep the best tour. The time is $O(n!)$ and the memory is $O(n)$. LastMile permits brute force up to 11 points (3,628,800 orders).",
      "answer": "<p>Held and Karp [3], and independently Bellman [4], saw that many tours share the same sub-problems. Suppose the van has visited a set $S$ of points and is now at point $j$. The best way to finish the trip does not depend on the order in which the van visited $S$. Thus we store one number for each pair $(S,j)$.</p><p>Let $dp[S][j]$ be the length of the shortest path that starts at vertex 0, visits each vertex of $S$ exactly one time, and ends at $j\\in S$. A set with one vertex has $dp[\\{j\\}][j]=w(0,j)$. For a larger set,</p><div class=\"show\">$$dp[S][j]=\\min_{k\\in S,\\ k\\ne j}\\Big(dp[S\\setminus\\{j\\}][k]+w(k,j)\\Big).$$</div><p>The best tour closes the path through all vertices:</p><div class=\"show\">$$\\mathrm{OPT}=\\min_{j}\\Big(dp[\\{1,\\dots,n-1\\}][j]+w(j,0)\\Big).$$</div><p>There are $2^{n-1}$ sets and $n-1$ choices for $j$, and each cell examines up to $n-1$ values of $k$. The time is $O(2^n n^2)$ and the memory is $O(2^n n)$. <span class=\"key\">This is much better than $n!$, but it is still exponential, and memory is the first limit.</span></p>",
      "aside": {
        "after": "one number for each pair $(S,j)$.",
        "ask": "How does the program store a set?",
        "body": "As a bitmask: bit $i$ is 1 if vertex $i+1$ is in the set. The program processes the sets in increasing numeric order. This is correct because $S\\setminus\\{j\\}$ is always a smaller number than $S$."
      }
    },
    {
      "key": "walk",
      "page": 7,
      "from": 505,
      "toPage": 8,
      "to": 198,
      "label": "MST walk",
      "location": "§4.5–4.6 · 2-approximation",
      "takeaway": "A walk around the tree costs 2·w(MST), shortcuts do not make it longer, and w(MST) < OPT.",
      "title": "A walk around the tree is at most two times the optimum",
      "intro": "A heuristic is fast, but what can it promise? Nearest neighbour starts at the depot, goes to the nearest point that the van has not visited, repeats, and returns. It takes $O(n^2)$ time and has no constant guarantee. In the worst case its tour is $\\Theta(\\log n)$ times the optimum [6].",
      "answer": "<p>The tree gives a heuristic with a guarantee. Build the MST. Walk around the tree depth-first from the depot, and write each vertex when the walk reaches it for the first time. Visit the vertices in that order and return to the depot.</p><div class=\"statement\"><p><button class=\"cite lead\" data-result=\"approx\">Claim §4.6</button> <span class=\"name\">(2-approximation)</span><b class=\"lead\">.</b> If the weights obey the triangle inequality $w(a,c)\\le w(a,b)+w(b,c)$, the tour is at most $2\\cdot\\mathrm{OPT}$.</p></div><p><i>Proof.</i> A full walk around the tree goes along each tree edge two times. Its length is $2\\cdot w(\\mathrm{MST})$. The tour follows the same walk but skips vertices that it has already visited. By the triangle inequality, a direct edge is never longer than the part of the walk that it replaces. Thus</p><div class=\"show\">$$w(\\mathrm{tour})\\le 2\\cdot w(\\mathrm{MST})\\lt 2\\cdot\\mathrm{OPT}.$$</div><p>The last step is Claim §4.2.<span class=\"qed\">$\\square$</span></p><p>This is the link between the two halves of the project. Prim and Kruskal do not solve the courier problem, but they give a route with a proven quality limit.</p>",
      "aside": {
        "after": "times the optimum [6].",
        "ask": "What is the usual fault?",
        "body": "The van ignores a distant point and must make a long trip to it at the end. On the 16 hubs, the nearest neighbour route leaves Guwahati for the end."
      }
    },
    {
      "key": "twoopt",
      "page": 8,
      "from": 210,
      "to": 568,
      "label": "2-opt",
      "location": "§4.7–4.8 · 2-opt",
      "takeaway": "Exchange two edges when that makes the tour shorter, until no exchange helps.",
      "title": "2-opt repairs a tour, two edges at a time",
      "intro": "The guarantee of the tree walk is a limit, not a good route. A repair step helps. <span class=\"nw\">2-opt</span> [5] improves a tour that already exists. Take two edges of the tour, $(a,b)$ and $(c,d)$. Remove them. Reconnect the two pieces as $(a,c)$ and $(b,d)$. This reverses the part of the tour between $b$ and $c$. Keep the change if",
      "formula": "w(a,c)+w(b,d)\\lt w(a,b)+w(c,d).",
      "answer": "<p>Repeat until no exchange makes the tour shorter. The result is a local optimum. One pass examines $O(n^2)$ pairs, and the number of passes is small in practice. Two tour edges that cross each other can always be improved by this exchange when the distances are straight-line distances. Thus a <span class=\"nw\">2-opt</span> tour has no crossings.</p><p>There is no guarantee that the local optimum is the global optimum.</p><p>The paper now has five solvers.</p><figure class=\"tablefig\" style=\"max-width:34em;margin-bottom:.9em\"><table class=\"booktabs\"><thead><tr><th>Solver</th><th>Time</th><th>Memory</th><th>Guarantee</th></tr></thead><tbody><tr><td>Brute force</td><td>$O(n!)$</td><td>$O(n)$</td><td>Optimal</td></tr><tr><td>Held-Karp</td><td>$O(2^n n^2)$</td><td>$O(2^n n)$</td><td>Optimal</td></tr><tr><td>Nearest neighbour</td><td>$O(n^2)$</td><td>$O(n)$</td><td>None ($\\Theta(\\log n)$ worst case)</td></tr><tr><td>MST walk</td><td>$O(m\\log n)$</td><td>$O(n+m)$</td><td>At most $2\\cdot\\mathrm{OPT}$</td></tr><tr><td>2-opt</td><td>$O(n^2)$ per pass</td><td>$O(1)$ extra</td><td>Not worse than its start tour</td></tr></tbody></table></figure>",
      "aside": {
        "after": "the local optimum is the global optimum.",
        "ask": "Does 2-opt always find the best tour?",
        "body": "No. On the 16 hubs, nearest neighbour followed by <span class=\"nw\">2-opt</span> stops at 7,636.2 km. That is 2.8% above the optimum of 7,429.8 km."
      }
    },
    {
      "key": "memory",
      "page": 9,
      "from": 557,
      "toPage": 10,
      "to": 454,
      "label": "Allocation",
      "location": "§5.2 · The graph in memory",
      "takeaway": "A growing array, one block for each list node, and one large table whose size depends on n.",
      "title": "Three ways to request memory at run time",
      "intro": "Each of these algorithms needs data structures whose size depends on the input. A C program requests such memory while it runs. The C standard library gives four functions [10]: <code style=\"font:.86em var(--mono)\">malloc</code> requests a block, <code style=\"font:.86em var(--mono)\">calloc</code> requests a block that is set to zero, <code style=\"font:.86em var(--mono)\">realloc</code> changes the size of a block, and <code style=\"font:.86em var(--mono)\">free</code> releases a block. LastMile uses three allocation patterns.",
      "answer": "<ol class=\"steps\"><li><span class=\"sc\">An array that grows.</span> The file reader does not know how many points follow. When the array is full, <code style=\"font:.86em var(--mono)\">realloc</code> doubles its capacity. Doubling makes the average cost of one insertion $O(1)$, because the program copies each element only a constant number of times on average.</li><li><span class=\"sc\">One block for each node.</span> Each edge adds one node to the adjacency list of each of its two ends. Each node is one <code style=\"font:.86em var(--mono)\">malloc</code>. The node goes to the head of the list in $O(1)$.</li><li><span class=\"sc\">One large block whose size depends on the input.</span> The <span class=\"nw\">Held-Karp</span> table has $2^{n-1}(n-1)$ cells. The program computes the size at run time and requests the table in one call. One array uses 8 bytes per cell and a second array uses 1 byte per cell.</li></ol><p>The third pattern sets the limit of the exact solver. <span class=\"key\">The table needs $2^{n-1}(n-1)\\times 9$ bytes, so its size doubles with each new point.</span></p>"
    },
    {
      "key": "tracker",
      "page": 10,
      "from": 463,
      "toPage": 11,
      "to": 517,
      "label": "Tracking",
      "location": "§5.3–5.5 · Memory tracking",
      "takeaway": "Wrappers count each block and each byte, and the tests assert that nothing is still allocated.",
      "title": "The program counts each byte that it uses",
      "intro": "The programmer is responsible for each block. Three errors are common. A memory leak: the program does not release a block. A dangling pointer: the program uses a block after <code style=\"font:.86em var(--mono)\">free</code>. A double free: the program releases the same block two times.",
      "answer": "<p>LastMile calls the wrappers <code style=\"font:.86em var(--mono)\">xmalloc</code>, <code style=\"font:.86em var(--mono)\">xcalloc</code>, <code style=\"font:.86em var(--mono)\">xrealloc</code> and <code style=\"font:.86em var(--mono)\">xfree</code> in place of the standard functions. Each wrapper puts a small header before the block. The header stores the size of the block. <code style=\"font:.86em var(--mono)\">xfree</code> reads the header, so it knows how many bytes to subtract from the live total. The program can thus report four numbers at any time: blocks allocated, blocks released, bytes in use now, and the peak.</p><p>Three rules keep the memory correct. One owner: each structure has one function that releases it. Read before release: the list loop reads <code style=\"font:.86em var(--mono)\">p-&gt;next</code> before it calls <code style=\"font:.86em var(--mono)\">xfree(p)</code>, which prevents a dangling pointer. Refuse, do not crash: the <span class=\"nw\">Held-Karp</span> solver returns an error value when $n\\gt 20$. It does not request a table that cannot fit.</p><p>Two tools check the rules. The test program asserts that the live byte count is zero and that the number of allocations equals the number of releases. The tests also run with AddressSanitizer and UndefinedBehaviorSanitizer, which report a leak, a use after free, or a double free.</p><p>The same test program checks the theory on 240 random instances with 2 to 13 points. For example, Prim and Kruskal give the same total weight, <span class=\"nw\">Held-Karp</span> and brute force give the same length, and the MST walk is at most 2 times the optimum.</p>"
    },
    {
      "key": "hubs",
      "page": 12,
      "from": 60,
      "to": 468,
      "label": "Case study",
      "location": "§6.2 · Case study",
      "takeaway": "Nearest neighbour is 31.4% above the optimum of 7,429.8 km. MST walk with 2-opt is optimal.",
      "title": "On 16 hubs, the tree walk with 2-opt finds the optimal route",
      "intro": "The measurements follow. The data file holds 16 cities in India. The distances are straight lines on the globe, not road distances. Prim and Kruskal both return 15 edges with a total of 5,815.8 km. Kruskal examined only 19 of the 120 sorted edges before the tree was complete. The table gives the courier tour from Nagpur.",
      "answer": "<figure class=\"tablefig\" style=\"max-width:31em;margin-bottom:.9em\"><table class=\"booktabs\"><thead><tr><th>Method</th><th style=\"text-align:right\">Length (km)</th><th style=\"text-align:right\">Above optimum</th></tr></thead><tbody><tr><td>MST (lower bound, not a route)</td><td style=\"text-align:right\">5,815.8</td><td style=\"text-align:right\">—</td></tr><tr><td>Held-Karp (exact)</td><td style=\"text-align:right\">7,429.8</td><td style=\"text-align:right\">0.0%</td></tr><tr><td>Nearest neighbour</td><td style=\"text-align:right\">9,760.3</td><td style=\"text-align:right\">+31.4%</td></tr><tr><td>Nearest neighbour, then <span class=\"nw\">2-opt</span></td><td style=\"text-align:right\">7,636.2</td><td style=\"text-align:right\">+2.8%</td></tr><tr><td>MST walk</td><td style=\"text-align:right\">9,208.6</td><td style=\"text-align:right\">+23.9%</td></tr><tr><td>MST walk, then <span class=\"nw\">2-opt</span></td><td style=\"text-align:right\">7,429.8</td><td style=\"text-align:right\">0.0%</td></tr></tbody></table></figure><p>The nearest neighbour route leaves Guwahati for the end. The last two legs, Ahmedabad to Guwahati and Guwahati to Nagpur, are 1,967 km and 1,402 km.</p><p>The MST walk is 1.58 times the MST. This is inside the proven limit of 2. After <span class=\"nw\">2-opt</span>, it is the optimal tour.</p><p>Held-Karp needs about 10 ms and 4.2 MB for 16 points. The search space has 653,837,184,000 tours, but the table has only 491,520 cells, and the solver fills half of them.</p>"
    },
    {
      "key": "random",
      "page": 13,
      "from": 60,
      "to": 781,
      "label": "Random instances",
      "location": "§6.3 · Route quality",
      "takeaway": "Without 2-opt both heuristics are about 20% above the optimum at 20 points. With 2-opt, within 4%.",
      "title": "On random points, 2-opt keeps both heuristics within 4% of the optimum",
      "intro": "One data set is not sufficient. The paper repeats the comparison on random instances: points with integer coordinates in a 1000 × 1000 square, with Euclidean distances. For 5 to 20 points, <span class=\"nw\">Held-Karp</span> gives the optimum. The table shows the mean ratio of tour length to optimal length for four of the eight sizes.",
      "answer": "<figure class=\"tablefig\" style=\"max-width:29em;margin-bottom:.9em\"><table class=\"booktabs\"><thead><tr><th style=\"text-align:right\">$n$</th><th style=\"text-align:right\">Nearest neighbour</th><th style=\"text-align:right\">+ <span class=\"nw\">2-opt</span></th><th style=\"text-align:right\">MST walk</th><th style=\"text-align:right\">+ <span class=\"nw\">2-opt</span></th></tr></thead><tbody><tr><td style=\"text-align:right\">5</td><td style=\"text-align:right\">1.022</td><td style=\"text-align:right\">1.000</td><td style=\"text-align:right\">1.025</td><td style=\"text-align:right\">1.000</td></tr><tr><td style=\"text-align:right\">10</td><td style=\"text-align:right\">1.150</td><td style=\"text-align:right\">1.003</td><td style=\"text-align:right\">1.151</td><td style=\"text-align:right\">1.004</td></tr><tr><td style=\"text-align:right\">16</td><td style=\"text-align:right\">1.132</td><td style=\"text-align:right\">1.033</td><td style=\"text-align:right\">1.201</td><td style=\"text-align:right\">1.031</td></tr><tr><td style=\"text-align:right\">20</td><td style=\"text-align:right\">1.203</td><td style=\"text-align:right\">1.018</td><td style=\"text-align:right\">1.204</td><td style=\"text-align:right\">1.026</td></tr></tbody></table></figure><p>Without <span class=\"nw\">2-opt</span>, both heuristics move away from the optimum as $n$ grows: about 20% above it at 20 points. The MST walk is a little worse than nearest neighbour on average, although only the MST walk has a guarantee. With <span class=\"nw\">2-opt</span>, both stay within 4% of the optimum.</p><p>For larger instances the optimum is not known. The paper then divides by the MST weight, which Claim §4.2 permits. From 50 to 1,000 points, the MST walk stays near 1.52 times the MST, well below the limit of 2. The true gap to the optimum is smaller than these values show.</p><p>The means use 30 instances for each size up to 16 points, 10 instances from 18 to 200 points, and 3 instances for 500 and 1,000 points.</p>"
    },
    {
      "key": "cost",
      "page": 14,
      "from": 60,
      "toPage": 15,
      "to": 600,
      "label": "Time and memory",
      "location": "§6.4–6.5 · Time and memory",
      "takeaway": "Held-Karp needs 85.5 MB at 20 points; the formula gives 3.4 GB at 25 and 130 GB at 30.",
      "title": "Memory stops the exact solver before time does",
      "intro": "The guarantee of the exact solvers has a cost. One more point makes brute force about 10 times slower near $n=10$. Two more points make <span class=\"nw\">Held-Karp</span> about 5 times slower.",
      "answer": "<figure class=\"tablefig\" style=\"max-width:32em;margin-bottom:.9em\"><table class=\"booktabs\"><thead><tr><th style=\"text-align:right\">$n$</th><th style=\"text-align:right\">Brute force (ms)</th><th style=\"text-align:right\">Held-Karp (ms)</th><th style=\"text-align:right\">Held-Karp peak memory (MB)</th></tr></thead><tbody><tr><td style=\"text-align:right\">8</td><td style=\"text-align:right\">0.050</td><td style=\"text-align:right\">0.004</td><td style=\"text-align:right\">0.008</td></tr><tr><td style=\"text-align:right\">11</td><td style=\"text-align:right\">36.3</td><td style=\"text-align:right\">0.142</td><td style=\"text-align:right\">0.088</td></tr><tr><td style=\"text-align:right\">16</td><td style=\"text-align:right\">—</td><td style=\"text-align:right\">7.93</td><td style=\"text-align:right\">4.22</td></tr><tr><td style=\"text-align:right\">18</td><td style=\"text-align:right\">—</td><td style=\"text-align:right\">39.4</td><td style=\"text-align:right\">19.1</td></tr><tr><td style=\"text-align:right\">20</td><td style=\"text-align:right\">—</td><td style=\"text-align:right\">210</td><td style=\"text-align:right\">85.5</td></tr></tbody></table></figure><p>The table size follows the formula $2^{n-1}(n-1)\\times 9$ bytes exactly. For $n=20$ the formula gives 89,653,248 bytes, which is 85.5 MB. The same formula gives 3.4 GB for 25 points and 130 GB for 30 points.</p><p>The times are approximate, because other users ran work on the server at the same time. The route lengths and the memory values are exact and repeatable.</p><p>The paper also compares the two tree algorithms on complete graphs with 50 to 1,000 points. Prim is faster in each row, for example 5.29 ms against 14.8 ms at 500 points. At 1,000 points the difference becomes small: 58.5 ms against 65.0 ms. Both algorithms return the same total weight in every run.</p>"
    },
    {
      "key": "end",
      "page": 15,
      "from": 619,
      "toPage": 16,
      "to": 484,
      "layout": "finale",
      "label": "Conclusion",
      "location": "§7–9 · Discussion and conclusion",
      "takeaway": "The tree gives the bound and the start tour; heuristics with 2-opt do the practical work.",
      "title": "The tree and the tour need each other",
      "intro": "The MST does not answer the courier question. But it gives the lower bound that lets us judge a heuristic, and the starting tour for the best result in the case study.",
      "answer": "<p>Exact methods end early. Dynamic programming moves the limit from 11 points to 20 points, but a van with 100 parcels is far outside this limit. Real delivery planning must use heuristics. A simple repair step is very effective: <span class=\"nw\">2-opt</span> is about 20 lines of C, and it reduced the gap of the nearest neighbour route on the India hubs from 31.4% to 2.8%.</p><p>The project has limits. It uses straight-line distances and one vehicle, with no capacity limit and no time windows. The Christofides algorithm [11] gives a tour of at most 1.5 times the optimum, and Or-opt and the Lin-Kernighan method usually give shorter tours than <span class=\"nw\">2-opt</span> [12]. The paper lists them as future work.</p><p>The main lesson is that a clear model, the correct data structure, and a measured comparison turn a problem with 653 billion candidates into one that a small program solves.</p>"
    }
  ],
  "results": [
    {
      "id": "cut",
      "label": "Cut property",
      "name": "Cheapest edge across a cut",
      "page": 4,
      "from": 338,
      "to": 436,
      "formal": "For any cut, the cheapest edge that crosses the cut belongs to a minimum spanning tree.",
      "plain": "A cut divides the vertices into two groups. The cheapest edge between the two groups is always safe to take. This explains why the greedy algorithms of Prim and Kruskal are correct. The paper gives a proof sketch."
    },
    {
      "id": "lb",
      "label": "Claim §4.2",
      "name": "MST lower bound",
      "page": 6,
      "from": 700,
      "to": 768,
      "formal": "For any graph with positive weights, $w(\\mathrm{MST})\\lt\\mathrm{OPT}$.",
      "plain": "Each tour is longer than the minimum spanning tree. Remove one edge from the best tour: the result is a spanning tree, and the MST is the cheapest spanning tree."
    },
    {
      "id": "approx",
      "label": "Claim §4.6",
      "name": "2-approximation",
      "page": 7,
      "from": 610,
      "to": 733,
      "formal": "If the weights obey the triangle inequality, the tour of the MST walk is at most $2\\cdot\\mathrm{OPT}$.",
      "plain": "Walk around the tree and skip the vertices that the walk has already visited. The tour is at most two times the best tour. The proof is on the next page of the paper and uses Claim §4.2.",
      "uses": [
        "lb"
      ]
    },
    {
      "id": "hubs",
      "label": "Hub case study",
      "name": "16 hubs, depot Nagpur",
      "page": 12,
      "from": 157,
      "to": 468,
      "formal": "On 16 Indian hubs with great-circle distances and the depot at Nagpur, the optimal tour is 7,429.8 km. Nearest neighbour gives 9,760.3 km (+31.4%), and 7,636.2 km (+2.8%) after 2-opt. The MST walk gives 9,208.6 km (+23.9%), and the optimal 7,429.8 km after 2-opt. The MST is 5,815.8 km.",
      "plain": "One data set. The lengths are exact and repeatable. The tree walk with 2-opt finds the optimal route. Nearest neighbour with 2-opt stops 2.8% above it."
    },
    {
      "id": "quality",
      "label": "Random-instance quality",
      "name": "2-opt: within 4% of optimum",
      "page": 13,
      "from": 356,
      "to": 595,
      "formal": "On random Euclidean instances with 5 to 20 points, the mean ratio of tour length to optimal length is at most 1.203 for nearest neighbour and at most 1.224 for the MST walk. With 2-opt it is at most 1.038 and 1.031.",
      "plain": "With 2-opt, both heuristics stay within 4% of the optimum. The means use 30 instances for each size up to 16 points and 10 instances for 18 and 20 points."
    },
    {
      "id": "cost",
      "label": "Exact-solver cost",
      "name": "Held-Karp: 85.5 MB at n = 20",
      "page": 15,
      "from": 60,
      "to": 374,
      "formal": "Held-Karp needs 210 ms and 85.5 MB of peak memory at 20 points. Brute force needs 36.3 ms at 11 points. The Held-Karp table size in bytes is exactly\n@2^{n-1}(n-1)\\times 9.",
      "plain": "The memory doubles with each new point. The formula gives 3.4 GB for 25 points and 130 GB for 30 points. The times are approximate, because the server was shared. The memory values are exact."
    },
    {
      "id": "pk",
      "label": "Prim against Kruskal",
      "name": "Prim is faster in each row",
      "page": 15,
      "from": 402,
      "to": 600,
      "formal": "On complete graphs with 50 to 1,000 points, Prim is faster than Kruskal in each row, for example 5.29 ms against 14.8 ms at 500 points. Both algorithms return the same total weight in every run.",
      "plain": "The graphs are complete, so the edge sort in Kruskal has much work. At 1,000 points the difference becomes small (58.5 ms against 65.0 ms). The paper gives the processor cache as a probable cause, but it did not measure this."
    }
  ],
  "definitions": {
    "graph|graphs": "A set of vertices and a set of edges. An edge joins two vertices.",
    "vertex|vertices": "A point of the graph. In this project, a delivery point.",
    "edge|edges": "A link between two vertices. In this project, a road between two points.",
    "weight|weights": "The number on an edge. In this project, the distance in kilometres.",
    "complete graph|complete weighted graph": "A graph in which each pair of vertices has an edge. With n vertices it has n(n − 1)/2 edges.",
    "path": "A sequence of edges that joins two vertices.",
    "connected": "A graph is connected if a path exists between each pair of vertices.",
    "cycle": "A path that returns to its first vertex.",
    "tree": "A connected graph with no cycle. A tree with n vertices has exactly n − 1 edges.",
    "spanning tree": "A tree that contains all n vertices of a connected graph and uses n − 1 edges of the graph.",
    "minimum spanning tree|MST": "The spanning tree with the smallest total weight.",
    "cut": "A division of the vertices into two groups. An edge crosses the cut if its ends are in different groups.",
    "greedy": "A greedy algorithm takes, at each step, the cheapest edge that is safe.",
    "tour|tours": "A cycle that visits each vertex exactly one time.",
    "triangle inequality": "w(a, c) ≤ w(a, b) + w(b, c). The direct way is never longer than a detour.",
    "exact algorithm|exact solver|exact method|exact": "An algorithm that always finds the best tour. It is slow for large n.",
    "heuristic|heuristics": "A fast method that can return a longer tour.",
    "local optimum": "A tour that no 2-opt exchange makes shorter. It is not always the best tour.",
    "binary min-heap|binary heap|priority queue": "A complete binary tree in an array. Each parent is smaller than its children, so the minimum is at index 0.",
    "union-find|disjoint set union": "A structure that keeps a collection of sets. find(v) returns the representative of the set that contains v. union(a, b) merges two sets.",
    "adjacency list": "One linked list of neighbours for each vertex. Memory O(n + m).",
    "adjacency matrix|distance matrix": "A table of n × n weights. Memory O(n²), and the weight of a pair in O(1).",
    "linked list": "A list in which each node holds data and a pointer to the next node.",
    "dynamic memory allocation": "The program requests memory at run time, because the size is not known when we compile the program.",
    "memory leak": "The program does not release a block. The memory is lost until the program stops.",
    "dangling pointer": "The program uses a block after free.",
    "double free": "The program releases the same block two times.",
    "bitmask": "A set stored as a number: bit i is 1 if vertex i + 1 is in the set.",
    "brute force": "An exact solver that computes the length of each order of the points. Time O(n!).",
    "Held-Karp": "An exact solver that uses dynamic programming. It stores one number for each pair of a visited set and a last point.",
    "nearest neighbour": "A heuristic: go to the nearest point that the van has not visited, repeat, and return to the depot.",
    "MST walk|tree walk": "A heuristic: walk around the minimum spanning tree depth-first, visit the vertices in the order of first arrival, and return to the depot.",
    "2-opt": "A local search: remove two edges of a tour and reconnect the two pieces, if that makes the tour shorter."
  },
  "symbols": {
    "n": "The number of vertices (delivery points).",
    "m": "The number of edges.",
    "w": "The weight of an edge: the distance in kilometres."
  },
  "references": [
    {
      "a": "J. B. Kruskal",
      "t": "On the shortest spanning subtree of a graph and the traveling salesman problem",
      "v": "Proceedings of the American Mathematical Society, vol. 7, no. 1, pp. 48–50, 1956",
      "role": "The source of Kruskal’s algorithm (Section 3.5)."
    },
    {
      "a": "R. C. Prim",
      "t": "Shortest connection networks and some generalizations",
      "v": "Bell System Technical Journal, vol. 36, no. 6, pp. 1389–1401, 1957",
      "role": "The source of Prim’s algorithm (Section 3.4)."
    },
    {
      "a": "M. Held and R. M. Karp",
      "t": "A dynamic programming approach to sequencing problems",
      "v": "Journal of the Society for Industrial and Applied Mathematics, vol. 10, no. 1, pp. 196–210, 1962",
      "role": "The source of the dynamic programming method of the exact solver (Section 4.4)."
    },
    {
      "a": "R. Bellman",
      "t": "Dynamic programming treatment of the travelling salesman problem",
      "v": "Journal of the ACM, vol. 9, no. 1, pp. 61–63, 1962",
      "role": "Found the same dynamic programming method independently (Section 4.4)."
    },
    {
      "a": "G. A. Croes",
      "t": "A method for solving traveling-salesman problems",
      "v": "Operations Research, vol. 6, no. 6, pp. 791–812, 1958",
      "role": "The source of the 2-opt exchange (Section 4.7)."
    },
    {
      "a": "D. J. Rosenkrantz, R. E. Stearns and P. M. Lewis II",
      "t": "An analysis of several heuristics for the traveling salesman problem",
      "v": "SIAM Journal on Computing, vol. 6, no. 3, pp. 563–581, 1977",
      "role": "The source of the $\\Theta(\\log n)$ worst case of nearest neighbour (Section 4.5)."
    },
    {
      "a": "R. M. Karp",
      "t": "Reducibility among combinatorial problems",
      "v": "In Complexity of Computer Computations, Plenum Press, 1972, pp. 85–103",
      "role": "The source of the statement that the decision version of the problem is NP-complete (Section 4.1)."
    },
    {
      "a": "R. E. Tarjan",
      "t": "Efficiency of a good but not linear set union algorithm",
      "v": "Journal of the ACM, vol. 22, no. 2, pp. 215–225, 1975",
      "role": "The source of the almost constant cost of one union-find operation (Section 2.4)."
    },
    {
      "a": "T. H. Cormen, C. E. Leiserson, R. L. Rivest and C. Stein",
      "t": "Introduction to Algorithms",
      "v": "3rd ed., MIT Press, 2009",
      "role": "A textbook in the reference list. The text of the paper does not cite it by number."
    },
    {
      "a": "B. W. Kernighan and D. M. Ritchie",
      "t": "The C Programming Language",
      "v": "2nd ed., Prentice Hall, 1988",
      "role": "The source of the four allocation functions of the C standard library (Section 2.3)."
    },
    {
      "a": "N. Christofides",
      "t": "Worst-case analysis of a new heuristic for the travelling salesman problem",
      "v": "Report 388, Graduate School of Industrial Administration, Carnegie Mellon University, 1976",
      "role": "Gives a tour of at most 1.5 times the optimum. The paper lists it as future work (Section 8)."
    },
    {
      "a": "D. L. Applegate, R. E. Bixby, V. Chvátal and W. J. Cook",
      "t": "The Traveling Salesman Problem: A Computational Study",
      "v": "Princeton University Press, 2006",
      "role": "The source of the statement that Or-opt and the Lin-Kernighan method usually give shorter tours than 2-opt (Section 8)."
    }
  ],
  "links": [
    [
      5,
      151.1,
      492.5,
      14.7,
      12.1,
      1
    ],
    [
      5,
      138.0,
      85.2,
      14.7,
      12.1,
      2
    ],
    [
      7,
      127.8,
      220.2,
      14.7,
      12.1,
      3
    ],
    [
      7,
      269.9,
      220.2,
      14.7,
      12.1,
      4
    ],
    [
      8,
      87.5,
      234.8,
      14.7,
      12.1,
      5
    ],
    [
      7,
      190.1,
      567.3,
      14.7,
      12.1,
      6
    ],
    [
      6,
      293.7,
      553.4,
      14.7,
      12.1,
      7
    ],
    [
      4,
      286.0,
      62.8,
      14.7,
      12.1,
      8
    ],
    [
      3,
      149.8,
      407.6,
      20.2,
      12.1,
      10
    ],
    [
      16,
      287.5,
      261.8,
      19.8,
      12.1,
      11
    ],
    [
      16,
      510.2,
      295.0,
      20.2,
      12.1,
      12
    ]
  ],
  "heights": [
    0,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548,
    866.0331171346548
  ]
};
