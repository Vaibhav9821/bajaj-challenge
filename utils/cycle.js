function hasCycle(node, visited, recStack, graph) {
  if (!visited.has(node)) {
    visited.add(node);
    recStack.add(node);

    const children = graph[node] || {};

    for (let child in children) {
      if (!visited.has(child) && hasCycle(child, visited, recStack, graph))
        return true;
      else if (recStack.has(child))
        return true;
    }
  }

  recStack.delete(node);
  return false;
}

module.exports = { hasCycle };