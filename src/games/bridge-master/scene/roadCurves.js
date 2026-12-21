// Cubic Hermite interpolation in stage space. Each built span owns its two
// tangents. A shared tangent rounds a join, with a flat crest at every turn.
export function roadCurves(pairs) {
  const sides = new Map();
  const ordered = pairs.map(([a,b]) => a.x < b.x ? [a,b] : [b,a]);
  for (const [a,b] of ordered) {
    const slope = (b.y-a.y)/(b.x-a.x);
    for (const node of [a,b]) {
      if (!sides.has(node.x)) sides.set(node.x, { left: [], right: [] });
      sides.get(node.x)[node === a ? "right" : "left"].push(slope);
    }
  }
  const tangent = x => {
    const { left, right } = sides.get(x);
    if (left.length !== 1 || right.length !== 1 || left[0]*right[0] <= 0) return 0;
    return 2*left[0]*right[0]/(left[0]+right[0]);
  };
  return ordered.map(([a,b]) => {
    const width = b.x-a.x;
    const c1 = a.y + tangent(a.x)*width/3, c2 = b.y - tangent(b.x)*width/3;
    return { a, b, c1, c2, at(x) {
      const t = Math.max(0, Math.min(1,(x-a.x)/width)), u = 1-t;
      return u*u*u*a.y + 3*u*u*t*c1 + 3*u*t*t*c2 + t*t*t*b.y;
    }};
  });
}

export function roadHeight(curves, x) {
  const span = curves.find(c => c.b.x >= x) ?? curves.at(-1);
  return span.at(x);
}
