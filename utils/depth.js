function getDepth(node, graph) {
  if (!graph[node] || Object.keys(graph[node]).length === 0) return 1;

  let max = 0;

  for (let child in graph[node]) {
    max = Math.max(max, getDepth(child, graph));
  }

  return max + 1;
}

module.exports = { getDepth };