// Fixed 60 Hz world ticks. Rendering, real input timing and the short cut-ins
// do not run here. Replaying the same seed, choices and tick numbers suffices.
import { DT, limit, radial } from "./ring";
import { field, cycle } from "./setup";
import { solve, range, bearing, norm, shorten, push } from "./contact";
import { material, powers, ropes, activate, rainfall, fall } from "./skills";
import { tickStatuses, chargeSpeed } from "./role-actions";
import { focus, footwork } from "./steering";
import { advanceZones } from "./zones";
export { DT };
export { bossHealth } from "./setup";
const { sin, cos } = Math;
export function game(...args) {
  const w = field(...args);
  for (const p of w.pets) {
    p.kills = [];
    p.finisher = null;
    material(w, p);
  }
  return w;
}
export function ready(w, p) {
  return (
    !!p &&
    !w.done &&
    !p.dead &&
    !p.side &&
    !p.ult &&
    !p.winding &&
    !w.player &&
    w.energy >= 1 &&
    w.chance?.p === p
  );
}
export function begin(w, p) {
  if (!ready(w, p)) return false;
  w.player = p;
  p.winding = true;
  w.energy = 0;
  w.chance = null;
  return true;
}
function fire(w, p, grade) {
  p.winding = false;
  p.uses++;
  p.lastUsed = w.t;
  if (w.pets.some((b) => b.ult && !b.dead)) w.stats.overlaps++;
  activate(w, p, grade);
  w.log.push({ at: w.t, p, grade });
  w.effect("launch", p, { grade });
}
export function release(w, p, grade) {
  if (w.player !== p || p.dead || w.done) return false;
  w.player = null;
  fire(w, p, grade);
  w.period = cycle + (w.offerRand() - 0.5) * 1.35;
  return true;
}
function drawOpportunity(w) {
  const list = w.pets.filter((p) => !p.side && !p.dead && !p.ult);
  if (!list.length) return;
  // Preserve surprise but never skip a continuously eligible fighter four
  // times. With two left allow occasional back-to-back chances.
  const due = list.filter((p) => p.missed >= 3);
  const pool = due.length
    ? due
    : list.length === 3
      ? list.filter((p) => p !== w.previous)
      : list;
  // An animal overlooked twice gets extra weight on the next draw.
  const weight = (p) =>
    p === w.previous ? 0.5 : 1 + Math.max(0, p.missed - 1) * 1.65;
  let ticket = w.offerRand() * pool.reduce((s, p) => s + weight(p), 0);
  const chosen =
    pool.find((p) => (ticket -= weight(p)) < 0) ?? pool[pool.length - 1];
  for (const p of list) p.missed = p === chosen ? 0 : p.missed + 1;
  chosen.offers++;
  w.previous = chosen;
  w.chance = { p: chosen, at: w.t, end: w.t + 2.75 };
}
function schedule(w) {
  if (!w.player) w.energy = Math.min(1, w.energy + DT / w.period);
  if (w.chance?.p.dead) w.chance = null;
  if (w.chance && w.chance.end <= w.t) {
    w.chance = null;
    w.energy = 0.54;
  }
  if (!w.chance && w.energy >= 1) drawOpportunity(w);
  if (w.bot && w.botAt <= w.t) {
    // Wild partners vary their execution independently of the player's
    // input stream. The first expedition leaves a little more breathing room.
    const roll = w.ai();
    const grade = w.boss
      ? 3
      : w.first
        ? roll < 0.5
          ? 1
          : 2
        : roll < 0.24
          ? 1
          : roll < 0.7
            ? 2
            : roll < 0.96
              ? 3
              : 4;
    fire(w, w.bot, grade);
    w.bot = null;
    w.botAt =
      w.t +
      (w.boss
        ? 2.76 + w.ai() * 0.75
        : (2.85 + w.ai() * 2.76) * (w.first ? 1.09 : 0.94));
  } else if (!w.bot && w.t >= w.botAt) {
    // Pick an available rival, rotating roles before repeats. The AI doesn't see
    // our input, grades or future opportunities.
    let pick,
      best = -Infinity;
    for (const b of w.pets) {
      if (!b.side || b.ult || b.dead) continue;
      const priority = w.ai() - b.uses;
      if (priority > best) {
        pick = b;
        best = priority;
      }
    }
    if (pick) {
      w.bot = pick;
      w.botAt = w.t + (w.boss ? 1.12 : 0.9);
      pick.winding = true;
      w.effect("windup", pick, { d: w.botAt - w.t });
    }
  }
}
// A micro-charge replaces the old delayed, guaranteed basic attack.
// Set a direction once: if the target dodges, the animal behind it gets hit.
function feet(w, p) {
  const b = p.target;
  if (!b || p.stun || p.drive) return;
  const d = range(p, b),
    ang = bearing(p, b),
    dx = cos(ang),
    dy = sin(ang);
  if (!p.ult) p.face = ang;
  const v = p.s.speed;
  const r = norm(p.x, p.y),
    boundary = limit((radial(w, p) - w.r + 86) / 75, 0, 1);
  const gap = d - p.rad - b.rad,
    wind = p.winding ? 0.46 : 1;
  if (!p.ult && !p.winding && !p.cd && gap < 72 && b.z < 47) {
    const impulse =
      (p.count % 3 === 2 ? 284 : 226) * Math.sqrt(p.mass) * chargeSpeed(p);
    p.vx = p.vx * 0.49 + dx * impulse;
    p.vy = p.vy * 0.49 + dy * impulse;
    p.swing = 0.27;
    p.drive = 0.226;
    p.count++;
    p.cd = 1.14 + w.rand() * 0.56;
    return;
  }
  // Take a run-up between tackles. A crowded animal circles away to create a lane.
  let f = gap > 65 ? 1 : p.cd > 0.59 ? -0.95 : gap > 16 ? 0.71 : 0.45;
  let lateral = sin(p.phase + w.t * 2.47) * (gap < 70 ? 1.06 : 0.32);
  if (!p.ult && !p.taunt) {
    const style = footwork(p, b, gap);
    lateral = lateral * style.turn + style.orbit;
    f = f * style.pace + style.chase;
  }
  const speed = (p.ult ? 1.26 : wind) * v;
  let tx =
    ((dx * f + dy * lateral) * (1 - boundary) - (boundary * p.x) / (r || 1)) *
    speed;
  let ty =
    ((dy * f - dx * lateral) * (1 - boundary) - (boundary * p.y) / (r || 1)) *
    speed;
  if (!p.taunt && p.buddy && !p.buddy.dead) {
    const trail = p.card.slot === 36 ? -80 : p.card.role === "辅助" ? 68 : -28;
    const x = p.buddy.x - p.x - dx * trail,
      y = p.buddy.y - p.y - dy * trail;
    const d = norm(x, y);
    if (d > 64) {
      const weight = limit((d - 64) / 164, 0, 0.72) * (1 - boundary);
      tx += ((v * x) / d - tx) * weight;
      ty += ((v * y) / d - ty) * weight;
    }
  }
  for (const s of w.pets) {
    if (p === s || s === b || s.dead || s.z > 48) continue;
    const d = range(p, s);
    if (d > 148) continue;
    const k = ((1 - boundary) * (148 - d) * 1.55) / (d || 1);
    tx += (p.x - s.x) * k;
    ty += (p.y - s.y) * k;
  }
  const traction = 5.7 * p.card.grip * (p.ice ? 0.08 : p.sticky ? 0.25 : 1);
  // Bounded steering: a hit cannot be cancelled by retargeting on the next tick.
  push(
    p,
    limit((tx - p.vx) * traction, -966, 966) * DT,
    limit((ty - p.vy) * traction, -966, 966) * DT,
  );
}
function evolve(w, p) {
  for (const key of [
    "cd",
    "think",
    "drive",
    "jet",
    "flash",
    "hitLock",
    "action",
    "swing",
    "stun",
    "squash",
  ])
    p[key] = Math.max(0, p[key] - DT * (key === "squash" ? 4.6 : 1));
  p.roll *= 0.93;
  if (!p.think || !p.target || p.target.dead) focus(w, p);
  const tether = p.gripped?.ult?.slot;
  const held = tether !== undefined && tether !== 59 && tether !== 8;
  if (!powers(w, p, DT) && !p.carry && !held) feet(w, p);
  if (p.trail && w.tick % 12 === 1) {
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 5) p.trail.shift();
  }
  if (p.carry && !p.ult?.flight) {
    const c = p.carry;
    p.z = c.height * Math.sin((Math.PI * (w.t - c.at)) / (c.end - c.at));
    p.vx += (c.vx - p.vx) * 0.23;
    p.vy += (c.vy - p.vy) * 0.23;
  }
  // A cornered guardian takes one inward run-up between casts. It can be
  // interrupted by another body, a grab, a stun or the shrinking shoreline.
  if (
    p.boss &&
    p.z < 12 &&
    !p.stun &&
    !p.drive &&
    w.t >= p.turnAt &&
    !p.winding &&
    !p.ult &&
    !p.gripped
  ) {
    const r = radial(w, p);
    if (r > w.r * 0.65) {
      const j = 236 / r;
      p.vx -= p.x * j;
      p.vy -= p.y * j;
      p.turnAt = w.t + 2.7;
      p.face = Math.atan2(-p.y, -p.x);
      p.swing = 0.24;
      p.drive = 0.21;
    }
  }
  const moving = norm(p.vx, p.vy);
  const drag =
    p.z > 36
      ? p.thrower
        ? 1.42
        : 0
      : p.sticky
        ? 13
        : p.ult?.n === 7
          ? 0.69
          : p.ult?.n === 4
            ? 1.49
            : p.ult?.n === 5
              ? 1.45
              : p.stun
                ? 2.16
                : p.drive
                  ? 1.18
                  : 1.36;
  // Footing affects recovery from a shove, never the HP calculation.
  const footing =
    p.z > 36
      ? 1
      : p.card.grip * (1 + (p.card.stability - 3) * (p.stun ? 0.23 : 0.075));
  const decay = Math.exp(-drag * DT * (p.ice ? 0.045 : p.sticky ? 1 : footing));
  p.vx *= decay;
  p.vy *= decay;
  const divisor = Math.max(1, moving / 158);
  p.dx = p.vx / divisor;
  p.dy = p.vy / divisor;
}
function eliminate(w, p, reason) {
  p.dead = true;
  p.time = w.t;
  p.reason = reason;
  p.winding = false;
  p.ult = null;
  p.z = 0;
  if (p.last && p.last.side !== p.side && w.t - p.lastTime < 1.7) {
    p.last.ko++;
    p.last.kills.push(p);
    p.finisher = p.last;
  }
  if (p === w.player) {
    w.player = null;
    w.energy = 0.92;
  }
  if (p === w.bot) {
    w.bot = null;
    w.botAt = w.t + 0.3;
  }
  if (w.chance?.p === p) w.chance = null;
  w.effect("out", p, {});
}
function finish(w) {
  const scores = [0, 0];
  for (const p of w.pets)
    if (!p.dead) scores[p.side] += 1000 + (100 * p.hp) / p.s.hp;
  if (scores[0] && scores[1] && w.t < w.timeout) return;
  const diff = scores[0] - scores[1];
  w.done = true;
  w.win =
    w.boss && scores[1] > 0 ? 1 : Math.abs(diff) < 0.01 ? 2 : diff > 0 ? 0 : 1;
}
export function step(w) {
  if (w.done) return;
  w.t = ++w.tick * DT;
  // Both layouts end at the same size; do not turn a late duel into a chase.
  const shrink = limit((w.t - 16) / 21.8, 0, 1);
  w.r = 300 * w.ring.width * (1 - shrink) + 142 * shrink;
  w.aspect = (300 * w.ring.depth * (1 - shrink) + 142 * shrink) / w.r;
  w.effects = w.effects.filter((f) => w.t < f.at + f.d);
  w.pools = w.pools.filter((f) => w.t < f.end);
  const list = w.pets.filter((p) => !p.dead);
  for (const p of list) {
    if (p.ult && p.ult.end <= w.t) {
      p.ult = null;
      if (!p.thrower && !p.carry) p.z = 0;
      p.think = 0;
    }
  }
  schedule(w);
  for (const p of list) {
    material(w, p);
    tickStatuses(w, p);
  }
  for (const p of list) evolve(w, p);
  rainfall(w, DT);
  advanceZones(w, DT);
  // Two substeps keep fast launches and stiff springs from tunnelling.
  const h = DT / 2;
  for (let i = 0; i < 2; i++) {
    ropes(w, h);
    for (const p of list) {
      fall(w, p, h);
      shorten(p, 799);
      p.x += p.vx * h;
      p.y += p.vy * h;
    }
    for (let pass = 0; pass < 2; pass++)
      for (let a = 0; a < list.length - 1; a++)
        for (let b = a + 1; b < list.length; b++)
          solve(w, list[a], list[b], pass === 0);
    for (const p of list) p.expansion = 0;
  }
  for (const p of list) {
    if (p.hp <= 0) eliminate(w, p, "hp");
    else if (p.z < 12 && radial(w, p) > w.r) eliminate(w, p, "out");
  }
  finish(w);
}
