const { sin, cos, min, max, PI } = Math,
  TAU = 2 * PI;
const ink = "#392846",
  white = "#fffdf3",
  lemon = "#ffef62",
  sky = "#baf9ff";
const sides = [-1, 1];
const clamp = (v) => max(0, min(v, 1));
const pop = (t) => 1 - Math.pow(1 - clamp(t), 3) + 0.1 * sin(PI * clamp(t));
const cache = new Map();
function shape(c, d, fill, edge = ink, w = 4) {
  if (typeof d === "string") {
    if (!cache.has(d)) cache.set(d, new Path2D(d));
    d = cache.get(d);
  }
  if (fill) {
    c.fillStyle = fill;
    c.fill(d);
  }
  if (edge && w) {
    c.lineWidth = w;
    c.strokeStyle = edge;
    c.stroke(d);
  }
}
function oval(c, x, y, rx, ry, fill, edge = ink, w = 4, a = 0) {
  const d = new Path2D();
  d.ellipse(x, y, rx, ry, a, 0, TAU);
  shape(c, d, fill, edge, w);
}
function place(c, x, y, a, s, fn) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  fn();
  c.restore();
}
function mirror(c, fn) {
  for (const side of sides) {
    c.save();
    c.scale(side, 1);
    fn(side);
    c.restore();
  }
}
function flare(c, x, y, s, t) {
  place(c, x, y, t * 0.55, s, () =>
    shape(
      c,
      "M0 -20 Q3 -3 15 0 Q3 3 0 20 Q-3 3 -15 0 Q-3 -3 0 -20",
      lemon,
      white,
      3,
    ),
  );
}
function shine(c, x, y, r) {
  oval(c, x, y, r, r * 0.51, white, null, 0, -0.53);
}

export {
  ink,
  white,
  lemon,
  sky,
  sides,
  clamp,
  pop,
  shape,
  oval,
  place,
  mirror,
  flare,
  shine,
};
