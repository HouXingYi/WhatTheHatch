// World-space hazards and paths. Each visible mark owns its position and
// activation tick, shared with the renderer. A mark can outlive its caster.
import { bearing, fx, push, range, norm } from "./contact";
import { limit, radial } from "./ring";
import { strike, ground, launch, slow, warm } from "./motion";
import { refill } from "./role-actions";
const { cos, sin } = Math;

export function zone(w, p, kind, o, r, life, props = {}) {
  const z = {
    p,
    slot: p.card.slot,
    kind,
    x: o.x,
    y: o.y,
    r,
    angle: p.face,
    at: w.t,
    end: w.t + life,
    trigger: w.t,
    power: p.power,
    used: false,
    ...props,
  };
  w.zones.push(z);
  return z;
}

export function missile(w, p, kind, o, angle, r, speed, life, props = {}) {
  return zone(w, p, kind, o, r, life, {
    angle,
    vx: cos(angle) * speed,
    vy: sin(angle) * speed,
    ...props,
  });
}

function gap(z, b) {
  if (!z.to) return range(z, b);
  const x = z.to.x - z.x,
    y = z.to.y - z.y;
  const t = limit(
    ((b.x - z.x) * x + (b.y - z.y) * y) / (x * x + y * y || 1),
    0,
    1,
  );
  return norm(b.x - z.x - t * x, b.y - z.y - t * y);
}

function missileStep(w, z, age, dt) {
  const { p, kind, power } = z;
  if (kind === "droplet" && age >= 0.42) {
    z.angle = bearing(z, p);
    z.vx = cos(z.angle) * 492;
    z.vy = sin(z.angle) * 492;
    if (range(p, z) < 20) {
      z.used = true;
      return;
    }
  }
  if (kind === "bamboo") {
    // Rear cylinder transfers its velocity only if it actually catches up.
    for (const v of w.zones) {
      if (
        v === z ||
        v.p !== p ||
        v.kind !== kind ||
        v.used ||
        v.index >= z.index ||
        range(v, z) > 43
      )
        continue;
      if (Math.abs(z.vx) + Math.abs(z.vy) < 70) continue;
      v.angle = bearing(z, v);
      const speed = norm(z.vx, z.vy) * 1.1;
      v.vx = cos(v.angle) * speed;
      v.vy = sin(v.angle) * speed;
      z.used = true;
      fx(w, "snap", p, 40, 0.3, v.angle, v.x, v.y);
      return;
    }
  }
  z.x += z.vx * dt;
  z.y += z.vy * dt;
  if (radial(w, z) > w.r + 14) {
    z.used = true;
    return;
  }
  if (kind === "droplet" && age < 0.42) return;
  for (const b of w.pets) {
    if (p === b || !ground(b) || range(z, b) > z.r + b.rad) continue;
    if (kind === "bamboo" && norm(z.vx, z.vy) < 60) {
      z.vx = b.vx * 0.35;
      z.vy = b.vy * 0.35;
      z.angle = Math.atan2(z.vy, z.vx);
      continue;
    }
    if (kind === "ice") strike(w, p, b, z.angle, 161, 249, power);
    if (kind === "puff") strike(w, p, b, z.angle, 204, 251, power);
    if (kind === "droplet") strike(w, p, b, z.angle, 185, 135, power);
    if (kind === "bamboo")
      strike(w, p, b, z.angle, 218, 344 - z.index * 54, power);
    fx(w, "snap", p, z.r * 1.6, 0.32, z.angle, z.x, z.y);
    z.used = true;
    break;
  }
}

function eruption(w, z) {
  const { p, r, power, kind } = z;
  fx(w, "blast", p, r, 0.47, z.angle, z.x, z.y);
  for (const b of w.pets) {
    if (!ground(b) || b === p || range(z, b) > r + b.rad * 0.3) continue;
    const a = bearing(z, b);
    if (kind === "bolt") strike(w, p, b, a, 105, 282, power);
    if (kind === "shoot") strike(w, p, b, a, 156, 245, power);
    if (kind === "hail") strike(w, p, b, a, 116, 286, power);
    if (kind === "vent") {
      strike(w, p, b, a, p.boss ? 328 : 290, p.boss ? 287 : 307, power);
      launch(p, b, 268);
    }
  }
  z.used = true;
}

function apply(w, z, b, d, dt) {
  const { p, kind, power, angle } = z;
  if (!ground(b) || d > z.r + b.rad * 0.32) return;
  const nx = cos(angle),
    ny = sin(angle);
  switch (kind) {
    case "snow":
      b.ice = true;
      break;
    case "ink":
      if (b.side === p.side) b.shelter = z;
      break;
    case "fern": {
      const before = norm(b.vx, b.vy);
      slow(b, Math.exp(-dt * 7 * power));
      if (b.side === p.side && before > 175 && !z.saved) {
        z.saved = true;
        p.hugs++;
      }
      break;
    }
    case "paw":
      if (p.side !== b.side || (b === p && (!z.solo || w.t - z.at < 0.18)))
        return;
      if (b.hp < b.s.hp) {
        refill(w, p, b, z.amount);
        z.used = true;
      } else if (!z.reserve.done) {
        warm(w, p, b, Math.min(z.amount, 12));
        z.used = true;
        z.reserve.done = true;
      }
      break;
    case "tideway":
      push(b, nx * 475 * power * dt, ny * 475 * power * dt);
      if (p.side === b.side && p !== b && !z.saved) {
        z.saved = true;
        p.hugs++;
      }
      break;
    case "brake":
    case "net":
    case "wafer": {
      if (b === p) return;
      const v = norm(b.vx, b.vy);
      if (v < 38) return;
      if (kind === "brake") slow(b, Math.max(0.04, 1 - 0.79 * power));
      if (kind === "wafer") slow(b, Math.max(0, 1 - (235 * power) / v));
      if (kind === "net") {
        const sign = (b.y - z.y) * nx - (b.x - z.x) * ny > 0 ? 1 : -1;
        slow(b, 0.29);
        strike(w, p, b, angle + sign * 1.57, 339, 147, power);
      }
      z.used = true;
      fx(w, "snap", p, 61, 0.28, angle, b.x, b.y);
      break;
    }
  }
}

export function advanceZones(w, dt) {
  for (const p of w.pets) p.ice = false;
  if (!w.zones.length) return;
  for (const z of w.zones) {
    if (z.used || w.t >= z.end) continue;
    const age = w.t - z.at;
    if (z.vx !== undefined) missileStep(w, z, age, dt);
    else if (
      z.kind === "hail" ||
      z.kind === "shoot" ||
      z.kind === "bolt" ||
      z.kind === "vent"
    ) {
      if (z.kind === "hail")
        z.z = 148 * Math.max(0, 1 - (age / (z.trigger - z.at)) ** 2);
      if (w.t >= z.trigger) eruption(w, z);
    } else if (w.t >= z.trigger) {
      for (const b of w.pets) {
        if (z.used) break;
        apply(w, z, b, gap(z, b), dt);
      }
    }
  }
  w.zones = w.zones.filter((z) => !z.used && z.end > w.t);
}
