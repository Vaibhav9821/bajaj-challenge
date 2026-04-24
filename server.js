const express = require("express");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

app.post("/bfhl", (req, res) => {
  let { data } = req.body;
  if (!Array.isArray(data)) data = [];

  const validEdges = [];
  const invalidEntries = [];
  const duplicateEdges = new Set();
  const seen = new Set();

  // 1) VALIDATION + DEDUP
  data.forEach(edge => {
    if (typeof edge !== "string") {
      invalidEntries.push(edge);
      return;
    }
    const e = edge.trim();
    const ok = /^[A-Z]->[A-Z]$/.test(e) && e[0] !== e[3];
    if (!ok) {
      invalidEntries.push(edge);
      return;
    }
    if (seen.has(e)) {
      duplicateEdges.add(e);
    } else {
      seen.add(e);
      validEdges.push(e);
    }
  });

  // 2) MULTI-PARENT (first parent wins)
  const parentOf = {};
  const edges = [];
  validEdges.forEach(e => {
    const [p, c] = e.split("->");
    if (!parentOf[c]) {
      parentOf[c] = p;
      edges.push(e);
    }
  });

  // 3) BUILD DIRECTED GRAPH
  const graph = {};
  const nodes = new Set();
  const childrenSet = new Set();

  edges.forEach(e => {
    const [p, c] = e.split("->");
    if (!graph[p]) graph[p] = {};
    graph[p][c] = {};
    nodes.add(p);
    nodes.add(c);
    childrenSet.add(c);
  });

  // 4) UNDIRECTED GRAPH (for components)
  const undirected = {};
  nodes.forEach(n => (undirected[n] = new Set()));
  edges.forEach(e => {
    const [p, c] = e.split("->");
    undirected[p].add(c);
    undirected[c].add(p);
  });

  // 5) FIND CONNECTED COMPONENTS
  const visited = new Set();
  const components = [];

  for (let n of nodes) {
    if (visited.has(n)) continue;
    const stack = [n];
    const comp = new Set();

    while (stack.length) {
      const cur = stack.pop();
      if (visited.has(cur)) continue;
      visited.add(cur);
      comp.add(cur);
      for (let nei of undirected[cur]) {
        if (!visited.has(nei)) stack.push(nei);
      }
    }
    components.push(comp);
  }

  // 6) CYCLE DETECTION (DFS)
  function hasCycle(node, vis, rec) {
    if (!vis.has(node)) {
      vis.add(node);
      rec.add(node);
      for (let child in (graph[node] || {})) {
        if (!vis.has(child) && hasCycle(child, vis, rec)) return true;
        if (rec.has(child)) return true;
      }
    }
    rec.delete(node);
    return false;
  }

  // 7) BUILD TREE (RECURSIVE)
  function buildTree(node) {
    const obj = {};
    for (let child in (graph[node] || {})) {
      obj[child] = buildTree(child);
    }
    return obj;
  }

  // 8) DEPTH
  function getDepth(node) {
    if (!graph[node] || Object.keys(graph[node]).length === 0) return 1;
    let max = 0;
    for (let child in graph[node]) {
      max = Math.max(max, getDepth(child));
    }
    return max + 1;
  }

  // 9) PROCESS COMPONENTS
  let hierarchies = [];
  let totalTrees = 0;
  let totalCycles = 0;
  let maxDepth = 0;
  let largestTreeRoot = null;

  components.forEach(comp => {
    const compNodes = [...comp];

    // nodes in this comp that appear as child
    const compChildren = new Set();
    edges.forEach(e => {
      const [p, c] = e.split("->");
      if (comp.has(c)) compChildren.add(c);
    });

    const roots = compNodes.filter(n => !compChildren.has(n));

    // PURE CYCLE (no root)
    if (roots.length === 0 && compNodes.length > 0) {
      totalCycles++;
      const root = compNodes.sort()[0]; // lexicographically smallest
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true
      });
      return;
    }

    // TREES (one or more roots)
    roots.forEach(root => {
      const vis = new Set();
      const rec = new Set();

      if (hasCycle(root, vis, rec)) {
        totalCycles++;
        hierarchies.push({
          root,
          tree: {},
          has_cycle: true
        });
      } else {
        const depth = getDepth(root);
        totalTrees++;

        if (
          largestTreeRoot === null ||
          depth > maxDepth ||
          (depth === maxDepth && root < largestTreeRoot)
        ) {
          maxDepth = depth;
          largestTreeRoot = root;
        }

        // 🔴 IMPORTANT FIX: include root at top level
        hierarchies.push({
          root,
          tree: { [root]: buildTree(root) },
          depth
        });
      }
    });
  });

  res.json({
    user_id: "vaibhav_24042006",
    email_id: "vg3229@srmist.edu.in",
    college_roll_number: "RA2311043010112",

    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: [...duplicateEdges],

    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: largestTreeRoot
    }
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});