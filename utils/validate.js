function isValidEdge(edge) {
  if (!edge || typeof edge !== "string") return false;

  const regex = /^[A-Z]->[A-Z]$/;
  if (!regex.test(edge)) return false;

  const [parent, child] = edge.split("->");
  if (parent === child) return false;

  return true;
}

module.exports = { isValidEdge };