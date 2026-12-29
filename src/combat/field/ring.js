// Only the floor boundary is elliptical. Distances between creatures,
// their radii, acceleration and collision impulses stay in world coordinates.
export const longArena = { width: 1.04, depth: 1.32 };
export const classic = { width: 1, depth: 1 };
export const radial = (w, p) => Math.hypot(p.x, p.y / w.aspect);
export function project(w, x, y, inset) {
  const k = Math.min(1, (w.r - inset) / (Math.hypot(x, y / w.aspect) || 1));
  return { x: x * k, y: y * k };
}
export function rimNormal(w, p) {
  const gy = p.y / (w.aspect * w.aspect);
  const r = Math.hypot(p.x, gy) || 1;
  return [p.x / r, gy / r];
}

export const limit = (x, low, high) => Math.max(low, Math.min(high, x));
export const DT = 1 / 60;
export const bearingAway = (w, p) => {
  const [nx, ny] = rimNormal(w, p);
  return Math.atan2(ny, nx);
};
