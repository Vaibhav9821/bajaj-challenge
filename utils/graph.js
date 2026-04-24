function buildGraph(edges) {
  const graph = {};
  const childrenSet = new Set();
  const nodes = new Set();

  edges.forEach(edge => {
    const [parent, child] = edge.split("->");

    if (!graph[parent]) graph[parent] = {};
    graph[parent][child] = {};

    nodes.add(parent);
    nodes.add(child);
    childrenSet.add(child);
  });

  return { graph, nodes, childrenSet };
}

function findRoots(nodes, childrenSet) {
  const roots = [...nodes].filter(node => !childrenSet.has(node));

  // If no root → cycle case → pick smallest
  if (roots.length === 0) {
    return [ [...nodes].sort()[0] ];
  }

  return roots;
}

module.exports = { buildGraph, findRoots };