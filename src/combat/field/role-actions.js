// Physics-side behavior only. All effects tick with the same slowed clock as
// movement. Preview, player and rival use identical actions and costs.
import { limit } from "./ring";
import { bearing, fx, push, range, thrust, hold, leverage } from "./contact";
import { radial, rimNormal } from "./ring";
const { sin, cos } = Math;

export function ally(w, p, cost) {
  let match = null,
    best = Infinity;
  for (const b of w.pets) {
    if (b.dead || b.hp <= 0 || b === p || b.side !== p.side) continue;
    const s = cost(w, p, b);
    if (s < best) {
      match = b;
      best = s;
    }
  }
  return match;
}
const nearAlly = (_, a, b) => range(a, b);
const weakAlly = (_, a, b) => (10000 * b.hp) / b.s.hp + range(a, b) * 0.01;
function outward(w, b) {
  const [x, y] = rimNormal(w, b);
  return b.vx * x + b.vy * y;
}
function slidingAlly(w, a, b) {
  const d = range(a, b);
  if (b.z > 46 || d > 190 || b.ult?.flight) return Infinity;
  return d * 0.5 - radial(w, b) - Math.max(0, outward(w, b)) * 0.76;
}

// The preferred friend is a steering hint, never an attack target.
export function escort(w, p) {
  if (p.card.n === 13) return ally(w, p, weakAlly);
  if (p.card.n === 15) return ally(w, p, nearAlly);
  if (p.card.n === 14) return ally(w, p, slidingAlly);
  return null;
}

export function refill(w, src, b, amount) {
  if (!b || b.dead || b.hp <= 0 || b.side !== src.side) return 0;
  const n = Math.min(b.s.hp - b.hp, amount);
  if (n <= 0) return 0;
  b.hp += n;
  b.stress = 100 * (1 - b.hp / b.s.hp);
  src.healed += n;
  w.effect("heal", b, { n, src, d: 0.46 });
  return n;
}

export function tickStatuses(w, p) {
  if (p.star) {
    if (p.star.end <= w.t) p.star = null;
    else if (p.star.before != null && p.hp > p.star.before)
      p.star.before = p.hp;
    else if (p.hp < (p.star.before ?? p.s.hp)) {
      refill(w, p.star.src, p, p.star.amount);
      p.star = null;
    }
  }
  if (p.taunt && (p.taunt.end <= w.t || p.taunt.src.dead)) {
    p.taunt = null;
    p.think = 0;
  }
  if (p.boost && p.boost.end <= w.t) p.boost = null;
  if (p.shield && p.shield.end <= w.t) p.shield = null;
  if (
    p.transfer &&
    (p.transfer.end <= w.t ||
      p.transfer.src.dead ||
      range(p, p.transfer.src) > 268)
  )
    p.transfer = null;
  if (p.gripped && (!p.gripped.ult || p.gripped.dead)) p.gripped = null;
  if (p.shelter && p.shelter.end <= w.t) p.shelter = null;
  if (p.carry && (p.carry.end <= w.t || p.carry.src.dead || p.ult?.flight)) {
    p.carry = null;
    if (!p.ult?.flight) p.z = 0;
  }
}

export function chargeSpeed(p) {
  if (p.taunt && p.target === p.taunt.src) {
    p.taunt.src.lures++;
    p.taunt = null;
    p.think = 0;
  }
  if (!p.boost) return 1;
  const { src, ratio } = p.boost;
  src.boosts++;
  p.boost = null;
  p.jet = 0.45;
  return 1 + ratio;
}

export function startRole(w, p, u, target) {
  const { n, grade } = u;
  if (n === 12) {
    u.radius = 188 + grade * 25;
    u.dir = p.face;
    u.next = 0.1;
  }
  if (n === 13) {
    const candidate = ally(w, p, weakAlly);
    const b = (u.mate = candidate || p);
    // A full team can store only a single short-lived charge for a later hit.
    u.reserve = b.hp === b.s.hp;
    u.budget = Math.round([10, 16, 20, 24, 32][grade] * (b === p ? 0.5 : 1));
    u.next = 0.17;
    if (b !== p) p.face = bearing(p, b);
  }
  if (n === 14) {
    const b = (u.mate = ally(w, p, slidingAlly));
    if (b) {
      u.sliding = outward(w, b) > 80;
      p.face = bearing(p, b);
    }
  }
  if (n === 15) {
    const b = (u.mate = ally(w, p, nearAlly) || p);
    const ratio = [0.08, 0.11, 0.14, 0.17, 0.2][grade];
    if (!b.boost || b.boost.ratio <= ratio)
      b.boost = { src: p, ratio, end: w.t + 2 };
    if (b !== p) p.face = bearing(p, b);
  }
  if (n === 16) {
    u.dir = p.face;
    u.mate = null;
    u.flung = null;
  }
  if (n === 17) {
    u.dir = bearing(p, target);
    u.hit = null;
    // A fixed leap line can be intercepted. Stepping back near the rim
    // really can eliminate the cat before the leap.
    p.vx = p.vx * 0.32 - 168 * cos(u.dir);
    p.vy = p.vy * 0.32 - 168 * sin(u.dir);
  }
}

export function lure(w, p, u, limitTargets = 2) {
  const candidates = w.pets
    .filter(
      (b) =>
        !b.dead &&
        p.side !== b.side &&
        !b.ult &&
        !b.winding &&
        b.z < 46 &&
        range(b, p) <= u.radius,
    )
    .sort((a, b) => range(a, p) - range(b, p))
    .slice(0, limitTargets);
  for (const b of candidates) {
    if (b.taunt && range(b, b.taunt.src) <= range(b, p)) continue;
    b.taunt = { src: p, end: b.taunt?.end ?? w.t + 1.2 };
    b.think = 0;
    // A charge that's already in progress still lands. No ability or QTE is interrupted.
  }
}

function battery(w, p, u, age) {
  const b = u.mate;
  if (!b) return;
  if (b.dead || range(p, b) > 305) {
    u.mate = null;
    fx(w, "snap", p, 46, 0.28, bearing(p, b));
    return;
  }
  if (age < u.next || u.count >= 4) return;
  u.count++;
  u.next += 0.34;
  if (u.reserve) {
    if (!b.star || b.star.amount < Math.min(12, u.budget))
      b.star = { src: p, amount: Math.min(12, u.budget), end: w.t + 2 };
    u.count = 4;
  } else {
    const part = (i) => Math.round((u.budget * i) / 4);
    refill(w, p, b, part(u.count) - part(u.count - 1));
  }
}

// A pair on the ground can share momentum; no teleport and no invulnerability.
function hug(w, p, u, dt) {
  const b = u.mate;
  const grip = Math.exp(-dt * (p.sticky ? 1 : 5.3) * u.power);
  p.vx *= grip;
  p.vy *= grip;
  if (!b) return;
  const d = range(p, b);
  if (b.dead || b.z > 46 || p.z > 46 || d > 220 || b.ult?.flight) {
    u.mate = null;
    return;
  }
  const a = (p.face = bearing(p, b));
  const pull = limit((d - b.rad - p.rad) * 11, 0, 940) * dt;
  const coupling =
    (1 - Math.exp(-dt * 12 * u.power)) / (1 / p.mass + 1 / b.mass);
  const x = (b.vx - p.vx) * coupling + pull * cos(a);
  const y = (b.vy - p.vy) * coupling + pull * sin(a);
  push(p, x, y);
  push(b, -x, -y);
  if (u.sliding && outward(w, b) < 35 && radial(w, b) < w.r) {
    p.hugs++;
    u.sliding = false;
    u.count = 1;
  } else if (!u.count && outward(w, b) > 80) u.sliding = true;
}

function opener(w, p, u, dt, age) {
  if (!u.mate && !u.flung && age <= 0.36) {
    let nearest = 154;
    for (const b of w.pets) {
      if (
        b.side === p.side ||
        b.gripped ||
        b.hp <= 0 ||
        b.dead ||
        b.z > 46 ||
        b.ult?.flight ||
        cos(bearing(p, b) - u.dir) < 0.35
      )
        continue;
      if (
        w.links.some((l) => l.b === b) ||
        w.pets.some((v) => v.ult?.n === 16 && v.ult.mate === b)
      )
        continue;
      const d = range(p, b);
      if (d < nearest) {
        u.mate = b;
        nearest = d;
      }
    }
    if (u.mate) u.holdUntil = hold(w, p, u.mate, 0.77 - age);
    if (!u.mate) {
      push(p, 870 * dt * cos(u.dir), 870 * dt * sin(u.dir));
      return;
    }
  }
  const b = u.mate;
  if (!b) return;
  const d = range(p, b);
  if (b.dead || d > 210 || p.z > 46 || b.z > 46 || b.ult?.flight) {
    b.gripped = null;
    u.mate = null;
    return;
  }
  const a = (p.face = bearing(p, b));
  const nx = cos(a),
    ny = sin(a);
  if (w.t < u.holdUntil) {
    const j = Math.max(0, d - b.rad - p.rad) * 14 * dt;
    const turn = 352 * dt;
    push(b, -j * nx - turn * ny, -j * ny + turn * nx);
    push(p, j * nx + turn * ny, j * ny - turn * nx);
    p.vx *= 0.955;
    p.vy *= 0.955;
    return;
  }
  const footing = (v) =>
    v.mass *
    v.card.grip *
    (0.5 + 0.15 * v.card.stability) *
    (v.sticky ? 1.55 : 1);
  const slips = footing(p) * 1.19 < footing(b);
  const loser = (u.flung = slips ? p : b);
  const dir = a + 0.83 + (slips ? Math.PI : 0);
  const force = 455 * u.power * thrust(p) * leverage(loser);
  push(loser, force * cos(dir), force * sin(dir));
  push(slips ? b : p, -0.27 * force * cos(dir), -0.27 * force * sin(dir));
  loser.last = slips ? b : p;
  loser.lastTime = w.t;
  loser.roll = 16;
  loser.stun = Math.max(loser.stun, 0.32);
  b.gripped = null;
  u.mate = null;
  fx(w, "throw", p, 91, 0.48, dir, loser.x, loser.y);
}

export function roleMove(w, p, u, dt, age) {
  if (u.n === 12) {
    if (age >= u.next) {
      lure(w, p, u);
      u.next = Infinity;
    }
    p.face = u.dir;
    const t = sin(age * 5);
    push(p, -sin(u.dir) * t * 205 * dt, cos(u.dir) * t * 205 * dt);
    return true;
  }
  if (u.n === 13) {
    battery(w, p, u, age);
    return false;
  }
  if (u.n === 14) {
    hug(w, p, u, dt);
    return true;
  }
  if (u.n === 15) return false;
  if (u.n === 16) {
    opener(w, p, u, dt, age);
    return !u.flung;
  }
  if (u.n === 17) {
    const dx = cos(u.dir),
      dy = sin(u.dir);
    if (age >= 0.14 && !u.second) {
      u.second = true;
      p.vx -= 64 * dx;
      p.vy -= 64 * dy;
    }
    if (age >= 0.3 && !u.leapt) {
      u.leapt = true;
      const speed = 664 * (0.65 + 0.35 * u.power);
      p.vx = p.vx * 0.21 + dx * speed;
      p.vy = p.vy * 0.21 + dy * speed;
      p.drive = 0.42;
      p.swing = 0.32;
    }
    return true;
  }
  return false;
}
