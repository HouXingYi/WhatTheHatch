// Shared operations for moves. No skill acts on a locked enemy unless it
// is in range at the strike tick. Loose bodies and hazards can hit either side.
import { range, bearing, fx, push, bruise, thrust } from "./contact";
import { limit } from "./ring";

export const snap = (p) => ({ x: p.x, y: p.y });
export const ground = (b) => !b.dead && b.hp > 0 && b.z < 46;
export const liveAlly = (a, b) => b && !b.dead && b.hp > 0 && a.side === b.side;
export function rivals(w, p, reach = Infinity) {
  return w.pets
    .filter((b) => ground(b) && b.side !== p.side && range(p, b) <= reach)
    .sort((a, b) => range(p, a) - range(p, b));
}
export function near(w, p, o, r, hit) {
  for (const b of w.pets) {
    if (b === p || !ground(b)) continue;
    const d = range(o, b);
    if (d <= r + b.rad * 0.36) hit(b, d, bearing(o, b));
  }
}
export function sector(w, p, a, r, arc, hit) {
  const threshold = Math.cos(arc);
  near(w, p, p, r, (b, d, theta) => {
    if (Math.cos(theta - a) >= threshold) hit(b, d, theta);
  });
}
export function offset(o, angle, d) {
  return { x: o.x + Math.cos(angle) * d, y: o.y + Math.sin(angle) * d };
}
export function lateral(o, b, a) {
  return (b.y - o.y) * Math.cos(a) - (b.x - o.x) * Math.sin(a);
}
export function along(o, b, a) {
  return (b.x - o.x) * Math.cos(a) + (b.y - o.y) * Math.sin(a);
}
export function drive(p, angle, speed, retain = 0.18) {
  p.vx = p.vx * retain + Math.cos(angle) * speed;
  p.vy = p.vy * retain + Math.sin(angle) * speed;
  p.face = angle;
  p.drive = 0.3;
  p.swing = 0.23;
}
export function slow(p, ratio) {
  p.vx *= ratio;
  p.vy *= ratio;
}
// Advance an animation beat once, including when a frame advances many ticks.
export function trigger(u) {
  if (u.count !== 0) return false;
  u.count = 1;
  return true;
}
export function strike(w, p, b, angle, impulse, dv, k = p.power) {
  if (!ground(b) || b === p) return;
  const x = Math.cos(angle),
    y = Math.sin(angle);
  const j = impulse * thrust(p) * k;
  push(b, x * j, y * j);
  if (Math.abs(j) > 97) {
    b.last = p;
    b.lastTime = w.t;
    b.stun = Math.max(
      b.stun,
      limit((Math.abs(j) / b.mass) * 0.00056, 0.04, 0.34),
    );
    b.roll = 6;
  }
  if (dv) bruise(w, p, b, dv * (0.4 + 0.6 * k), x, y, true);
  if (Math.abs(j) > 210 || dv >= 230)
    fx(w, "slam", p, 52, 0.24, angle, b.x, b.y);
}
export function launch(p, b, speed) {
  if (b.ult?.flight || b.carry || b.z > 45) return;
  b.thrower = p;
  b.vz = speed / Math.sqrt(b.mass);
  b.z = 2;
}
export function pulse(w, p, point, r, j, dv, k = p.power) {
  fx(w, "blast", p, r, 0.44, p.face, point.x, point.y);
  near(w, p, point, r, (b, d, a) =>
    strike(w, p, b, a, j * (1 - (0.28 * d) / r), dv, k),
  );
}
// Negative impulses pull inward. Travel sectors sample world positions, not
// the attacker's initial choice of target.
export function sweep(w, p, angle, r, arc, j, dv) {
  sector(w, p, angle, r, arc, (b, d, a) =>
    strike(w, p, b, a, j * (1.08 - (0.25 * d) / r), dv),
  );
}
export const stop = (p) => {
  slow(p, 0.79);
  return true;
};
export const budget = (u, b, p) =>
  Math.round([10, 16, 20, 24, 32][u.grade] * (b === p ? 0.5 : 1));
export function warm(w, p, b, amount) {
  if (!liveAlly(p, b) || amount <= 0) return;
  if (!b.star || b.star.amount < amount)
    b.star = { src: p, before: b.hp, amount, end: w.t + 2 };
}
export function cushion(w, p, b, amount) {
  if (!liveAlly(p, b)) return;
  if (!b.shield || b.shield.amount < amount)
    b.shield = { src: p, amount, end: w.t + 2 };
}
