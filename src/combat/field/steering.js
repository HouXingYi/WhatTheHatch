import { range, norm } from "./contact";
import { radial } from "./ring";
import { ally, escort } from "./role-actions";

const weak = (_, p, b) => b.hp / b.s.hp;
const outer = (w, p, b) => -radial(w, b);
const fast = (_, p, b) => -norm(b.vx, b.vy);
const close = (_, p, b) => range(p, b);
const targets = {
  2: close,
  6: fast,
  7: weak,
  9: (_, p, b) => -b.cd,
  15: outer,
  18: outer,
  19: weak,
  20: fast,
  36: close,
  42: outer,
  44: fast,
  48: weak,
  50: weak,
  54: close,
  55: close,
  56: weak,
  64: close,
  65: outer,
  69: outer,
  74: (_, p, b) => norm(b.vx, b.vy),
  76: close,
};
function follow(w, p) {
  const cost = targets[p.card.slot];
  return cost ? ally(w, p, cost) : null;
}

function preference(w, p, b) {
  switch (p.card.slot) {
    case 1:
      return b === p.target ? -74 : 0;
    case 3:
    case 13:
    case 20:
      return -Math.min(125, norm(b.vx, b.vy) * 0.36);
    case 34:
    case 79:
      return (120 * b.hp) / b.s.hp;
    case 47:
      return p.target === b ? 45 : 0;
    case 45:
    case 73:
      return Math.min(120, norm(b.vx, b.vy) * 0.45);
    case 53:
      return isolated(w, b) ? -108 : 12;
    case 58:
      return -range(p, b) * 0.42;
    case 60:
      return -102 * b.mass;
    case 61:
      return -b.rad * 7;
    case 69:
      return b.target === p.buddy ? -92 : 0;
    case 75:
    case 41:
      return Math.min(
        98,
        (((b.x - p.x) * b.vx + (b.y - p.y) * b.vy) / (range(p, b) || 1)) * 0.45,
      );
    case 80:
      return radial(w, b) * 0.49;
    default:
      return 0;
  }
}
export function isolated(w, b) {
  return !w.pets.some(
    (v) => v !== b && !v.dead && v.side === b.side && range(v, b) < 146,
  );
}

export function focus(w, p) {
  p.buddy = escort(w, p) || follow(w, p);
  if (p.taunt && !p.ult && !p.winding) {
    p.target = p.taunt.src;
    p.think = 0.1;
    return;
  }
  let best = Infinity;
  for (const b of w.pets) {
    if (p.side === b.side || b.dead) continue;
    let cost =
      range(p, b) +
      w.rand() * 83 +
      (b.z > 46 ? 200 : 0) -
      (b === p.target ? 19 : 0);
    // Positioning tendencies bias ordinary movement without forcing a
    // matchup. A closer threat can still intercept every kind of fighter.
    if (p.card.role === "刺客") cost -= 64 * (1 - b.hp / b.s.hp);
    if (p.card.role === "推手") cost -= radial(w, b) * 0.16;
    if (p.card.role === "坦克" && b.target?.side === p.side && b.target !== p)
      cost -= 35;
    if (p.card.role === "斗士" || p.card.role === "控场") {
      for (const other of w.pets)
        if (
          other !== b &&
          !other.dead &&
          other.side === b.side &&
          range(b, other) < 125
        )
          cost -= 24;
    }
    if (
      b.shelter &&
      range(b.shelter, p) > b.shelter.r &&
      range(b, b.shelter) <= b.shelter.r
    )
      cost += 410;
    if (p.buddy && !p.buddy.dead) cost += range(p.buddy, b) * 0.23;
    cost += preference(w, p, b);
    if (cost < best) {
      best = cost;
      p.target = b;
    }
  }
  p.think = 0.34 + w.rand() * 0.23;
}

// Footwork only biases approach and circling. It never alters collision
// resolution, targeting rules or the timing of an ongoing dash.
const normal = { turn: 1, orbit: 0, pace: 1, chase: 0 };
const steps = {};
function pattern(slots, turn, orbit, pace, chase) {
  for (const slot of slots) steps[slot] = { turn, orbit, pace, chase };
}
pattern([2, 11, 39, 54, 65], 1.4, 0.22, 0.92, 0);
pattern([4, 12, 14, 16, 25, 27, 51, 62], 0.81, 0, 1.22, -0.15);
pattern([5, 8, 10, 30, 35, 37, 43, 59, 66, 71, 72, 77], 0.84, -0.18, 1, 0.21);
pattern([17, 28, 41, 55, 63, 67], 0.25, 0, 1, 0.12);
pattern([1, 29, 53, 60, 61, 68], 0.53, 0.09, 0.86, 0.29);
pattern([3, 21, 22, 38, 49, 50, 70, 76], 0.71, 0, 0.7, 0.03);
pattern([26, 33, 34, 46, 52, 78, 79], 1.05, 0.41, 0.9, 0);
pattern([32, 56, 58], 1.52, -0.29, 1, -0.08);
pattern([23, 47, 75], 1, -0.08, 1.08, 0.09);
export function footwork(p) {
  return steps[p.card.slot] || normal;
}
