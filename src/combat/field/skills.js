// A move can supply locomotion, change a physical property, create constraints
// or move the ground. None of the moves inspect another creature's species.
import { limit } from "./ring";
import {
  fx,
  blast,
  range,
  bearing,
  norm,
  push,
  bruise,
  hold,
  leverage,
  thrust,
} from "./contact";
import { radial, project as inside, rimNormal } from "./ring";
import { roleMove, startRole } from "./role-actions";
const { cos, sin, PI } = Math;
import { moves } from "./moves";
const durations = [
  2.48, 1.95, 2.2, 2.14, 3.1, 2.52, 3.32, 2.84, 1.75, 2.8, 1.54, 1.45, 1.58,
  1.56, 1.63, 1.15, 1.32, 1.15,
];
const near = (w, p) =>
  w.pets
    .filter((b) => b !== p && !b.dead && b.z < 46)
    .sort((a, b) => range(p, a) - range(p, b));
const aim = (w, p) =>
  near(w, p).find((b) => b.side !== p.side) ||
  w.pets.find((b) => !b.dead && b.side !== p.side) || {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
  };
export function activate(w, p, grade) {
  const n = p.card.n,
    power = [0.61, 0.76, 0.96, 1.11, 1.39][grade];
  const move = moves[p.card.slot];
  const duration = move
    ? move.duration
    : durations[n] *
      ([0, 3, 4, 5, 6, 7, 9].includes(n) ? 0.66 + 0.34 * power : 1);
  const target = aim(w, p);
  p.face = bearing(p, target);
  p.power = power;
  p.stun = 0;
  p.swing = 0.18;
  p.think = 0;
  p.action = 0.16;
  const u = (p.ult = {
    n,
    slot: p.card.slot,
    dir: p.face,
    target: target.side === undefined ? null : target,
    origin: { x: p.x, y: p.y },
    at: w.t,
    end: w.t + duration,
    power,
    grade,
    next: 0,
    count: 0,
  });
  fx(w, "launch", p, 114, 0.52);
  if (move) {
    move.start?.(w, p, u);
    return;
  }
  if (n >= 12) startRole(w, p, u, target);
  if (n === 10 || n === 2) {
    // Ballistic takeoff. Fix the intended landing spot NOW; enemies can move.
    u.takeoff = { x: p.x, y: p.y };
    const airborne = n === 10 ? 1.26 : 1.94;
    if (n === 10) {
      const choices = near(w, p).filter((b) => b.side !== p.side);
      let best = -Infinity,
        anchor = target;
      for (const b of choices) {
        const score = choices.reduce(
          (v, c) => v + Math.max(0, 1 - range(b, c) / 208),
          0,
        );
        if (score > best) {
          anchor = b;
          best = score;
        }
      }
      u.aim = inside(
        w,
        anchor.x + anchor.vx * 0.15,
        anchor.y + anchor.vy * 0.15,
        70,
      );
    } else
      u.aim = inside(
        w,
        p.x * 0.15 - p.vx * 0.17,
        p.y * 0.15 - p.vy * 0.17,
        110,
      );
    u.flight = airborne;
    p.vx = (u.aim.x - p.x) / airborne;
    p.vy = (u.aim.y - p.y) / airborne;
    p.z = 2;
    p.vz = 0;
    p.thrower = null;
  }
  if (n === 3 || n === 11 || n === 8) {
    // Aim at the nearest rival. Only rival bodies are valid hook targets.
    u.seekUntil = n === 8 ? 0.62 : 0.34;
    u.grabs = n === 3 ? 3 : 1;
  }
  if (n === 7) jumpAt(p, target, 338 * power);
}
function jumpAt(p, target, speed) {
  const angle = bearing(p, target);
  p.face = angle;
  // Keep part of the incoming momentum. Finishing a dash does not reset velocity.
  p.vx = p.vx * 0.24 + speed * cos(angle);
  p.vy = p.vy * 0.24 + speed * sin(angle);
}
function grapple(w, p, u, age) {
  const { power, n } = u;
  const reach = (n === 3 ? 238 : n === 8 ? 167 : 409) * (0.73 + 0.27 * power);
  const dir = p.face;
  const candidates = near(w, p).filter(
    (b) =>
      b.side !== p.side &&
      !b.gripped &&
      b.hp > 0 &&
      !b.ult?.flight &&
      range(p, b) <= reach + b.rad &&
      !w.links.some((l) => l.b === b) &&
      !w.pets.some((v) => v.ult?.n === 16 && v.ult.mate === b),
  );
  let chosen;
  if (n === 3) chosen = candidates.slice(0, u.grabs);
  else {
    const front = candidates.filter((b) => cos(bearing(p, b) - dir) > 0.48);
    // First body met by the jaws. Long arms try a wider, farther reach.
    chosen = n === 11 ? front.slice(-1) : front.slice(0, 1);
  }
  for (const b of chosen) {
    const life = n === 3 ? 1.16 : n === 8 ? 1.03 : 0.76;
    w.links.push({
      a: p,
      b,
      n,
      at: w.t,
      end: hold(w, p, b, life),
      power,
      rest: range(p, b),
      dir,
      reach,
    });
    // A jaw snapping shut hurts even with no nearby bodies to swing into.
    if (n === 8)
      bruise(w, p, b, (224 * power) / b.mass, cos(dir), sin(dir), true);
    u.grabs--;
  }
  if (age > u.seekUntil) u.grabs = 0;
}
// Implicitly damped elastic tether; apply equal and opposite impulses even
// for asymmetric masses. Moving the attachment point winds the throw up.
export function ropes(w, dt) {
  for (let i = w.links.length - 1; i >= 0; i--) {
    const l = w.links[i],
      { a, b, n, at, end, power, dir } = l;
    const d = range(a, b),
      age = w.t - at,
      frac = age / (end - at);
    const gap = a.rad + b.rad + 2;
    const detached =
      a.dead ||
      a.side === b.side ||
      !a.ult ||
      b.dead ||
      a.z > 50 ||
      (b.z > 50 && (n !== 11 || b.ult?.flight)) ||
      d > l.reach * 1.38 + 35;
    if (detached || w.t >= end) {
      w.links.splice(i, 1);
      if (b.gripped === a) b.gripped = null;
      if (detached || n === 3) {
        fx(
          w,
          "snap",
          a,
          48,
          0.32,
          bearing(a, b),
          (a.x + b.x) / 2,
          (a.y + b.y) / 2,
        );
      } else {
        const outDir = norm(b.x, b.y) > 85 ? Math.atan2(b.y, b.x) : dir;
        const angle = n === 8 ? bearing(a, b) : outDir;
        const impulse = (n === 8 ? 326 : 278) * leverage(b) * power * thrust(a);
        push(b, impulse * cos(angle), impulse * sin(angle));
        push(a, -impulse * 0.36 * cos(angle), -impulse * 0.36 * sin(angle));
        b.last = a;
        b.lastTime = w.t;
        b.stun = Math.max(0.32, b.stun);
        b.roll = 13;
        if (!b.ult?.flight) {
          b.thrower = a;
          b.vz = ((n === 8 ? 211 : 163) * power) / b.mass;
        }
        fx(w, "throw", a, 89, 0.45, angle, b.x, b.y);
      }
      continue;
    }
    const alpha = bearing(a, b),
      nx = cos(alpha),
      ny = sin(alpha);
    const desired = Math.max(gap, l.rest * (1 - Math.min(1, frac * 1.75)));
    const stretch = d - desired;
    const along = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    const pull = limit(stretch * 59 + 9 * along, 0, 1560 * power);
    // Sideways sweep of the jaw; the long arm can hoist light bodies.
    let side = 0;
    if (n !== 3) {
      const sweep = n === 8 ? sin(frac * 10.8) * 1.13 : (frac - 0.5) * 2.55;
      const rate = (b.vy - a.vy) * nx - (b.vx - a.vx) * ny;
      side = limit(
        2500 * power * sin(dir + sweep - alpha) - 5 * rate,
        -2470,
        2470,
      );
    }
    const jx = (pull * nx + side * ny) * dt,
      jy = (pull * ny - side * nx) * dt;
    push(a, jx, jy);
    push(b, -jx, -jy);
    // A heavy opponent cannot be lifted as high. A flying one breaks free.
    if (n === 11 && !b.ult?.flight && age > 0.08) {
      b.thrower = a;
      const height = limit((121 * power) / b.mass - 27, 0, 138);
      b.vz += (115 * (height - b.z) - 17 * b.vz + 1370) * dt;
    }
    if (n !== 3) b.stun = Math.max(b.stun, 0.07);
  }
}
export function material(w, p) {
  const { mass, radius } = p.s;
  const u = p.ult,
    n = u?.n;
  let scale = 1,
    // Flexible tails and cloud fur soften head-on impacts. Support units
    // can still be pushed out at full speed.
    toughness =
      p.card.role === "辅助"
        ? 0.79
        : p.card.role === "控场"
          ? 0.93
          : p.card.role === "斗士"
            ? 1.092
            : 1,
    bounce = 0.48,
    load = 1,
    spin = 0;
  if (u) {
    const age = w.t - u.at,
      power = u.power,
      remaining = u.end - w.t;
    const swell = Math.min(1, age / 0.22, remaining / 0.28) * power;
    const move = moves[u.slot];
    if (move) {
      if (move.armor) toughness = move.armor;
      load += (move.mass || 0) * swell;
      if (move.spin) spin = move.spin * swell;
      if (move.grow) scale += move.grow * swell;
      if (u.slot === 69 && u.braked) load += 3.7;
      if (u.slot === 35 && age < 0.46) scale = 0.7;
    }
    if (n === 0) {
      scale += 0.53 * swell;
      spin = 510 * swell;
      toughness = 0.51;
      load += 0.19 * swell;
    }
    if (n === 1) {
      spin = 141 * swell;
      toughness = 0.94;
    }
    if (n === 4) {
      load += 0.08 * swell;
      toughness = 0.94;
    }
    if (n === 5) {
      bounce = 1.08;
      toughness = 0.62;
    }
    if (n === 6) {
      scale += 0.78 * swell;
      load += 4.4 * swell;
      toughness = 0.66;
    }
    if (n === 7) {
      scale += 0.35 * swell;
      bounce = 1.28 + 0.32 * power;
      toughness = 0.46;
    }
    if (n === 8 || n === 11 || n === 3) {
      load += 0.1 * swell;
      toughness = 0.75;
    }
    if (n === 9) {
      load += 8 * swell;
      toughness = 0.48;
      bounce = 0.71;
    }
    if (n === 10) {
      load += 1.31 * swell;
    }
    if (n === 2) {
      toughness = 0.7;
    }
    if (n === 12) {
      toughness = 0.75;
      load += 1.35 * swell;
      bounce = 0.92;
    }
    if (n === 13 || n === 15) toughness = 0.53;
    if (n === 14) {
      bounce = 0.15;
      load += 0.36 * swell;
      toughness = 0.64;
    }
    if (n === 16) {
      toughness = 0.69;
    }
    if (n === 17 && !u.hit) {
      toughness = 0.48;
    }
  }
  p.mass = mass * load;
  p.scale = scale * (p.boss ? 1.42 : 1);
  p.spin = spin;
  p.bounce = bounce;
  // A perfectly timed windup lets even a small caster brace against
  // backlash while the move is active. It still takes the same impulse.
  const brace = u?.grade === 4 ? 0.77 : u?.grade === 3 ? 0.95 : 1;
  p.cushion = toughness * p.s.strain * brace;
  p.expansion = Math.max(0, (radius * scale - p.rad) * 60);
  p.rad = radius * scale;
  p.sticky = false;
  if (p.z < 12)
    for (const pool of w.pools) {
      if (range(p, pool) < pool.r + p.rad * 0.16) {
        p.sticky = true;
        break;
      }
    }
}
export function powers(w, p, dt) {
  const u = p.ult;
  if (!u) return false;
  const { n, power, end } = u,
    age = w.t - u.at;
  if (n >= 18) {
    const move = moves[u.slot];
    return move.tick?.(w, p, u, age, dt) ?? false;
  }
  if (n >= 12) return roleMove(w, p, u, dt, age);
  if (n === 10 || n === 2) {
    const t = Math.min(1, age / u.flight);
    if (t < 1) {
      p.z =
        (n === 10 ? 218 : 134) *
        Math.sin(Math.PI * Math.pow(t, n === 10 ? 1.04 : 0.77));
      // Correct only gently in flight. Other airborne bodies may deflect us.
      const remaining = Math.max(0.14, u.flight - age);
      p.vx += ((u.aim.x - p.x) / remaining - p.vx) * dt * 4;
      p.vy += ((u.aim.y - p.y) / remaining - p.vy) * dt * 4;
      return true;
    }
    if (!u.landed) {
      p.z = 0;
      p.squash = 1;
      p.vx *= 0.09;
      p.vy *= 0.09;
      u.landed = true;
      blast(w, p, n === 10 ? 181 : 184, (n === 10 ? 321 : 355) * power);
    }
    return true;
  }
  if (n === 1 && age >= u.next && u.count < 5) {
    const angle = p.face + u.count * PI * 0.4;
    w.drops.push({
      x: p.x,
      y: p.y,
      z: 44,
      p,
      at: w.t,
      end: w.t + 0.34,
      power,
      vx: 470 * cos(angle) + p.vx * 0.4,
      vy: 470 * sin(angle) + p.vy * 0.4,
    });
    u.count++;
    u.next += 0.265;
  }
  if (u.grabs && age > 0.065) grapple(w, p, u, age);
  if (n === 4 || n === 5) {
    const dash = n === 4;
    if (age >= u.next) {
      let target = aim(w, p);
      if (!dash && target === u.last) {
        target =
          near(w, p).find((b) => b.side !== p.side && b !== u.last) || target;
      }
      jumpAt(p, target, (dash ? 358 : 396) * (0.36 + 0.64 * power));
      u.last = target;
      u.next = age + (dash ? 0.695 : 0.49);
      p.swing = 0.13;
      p.drive = 0.27;
      p.stun = 0;
    }
    if (dash && p.drive > 0 && !p.sticky) {
      // Tiny legs continue to drive after impact. A bad glancing hit drifts
      // sideways; a head-on rebound overcomes the remaining thrust.
      const along = p.vx * cos(p.face) + p.vy * sin(p.face);
      const thrust = limit(425 * power - along, 0, 320) * dt * 3.45;
      if (along > -110) {
        p.vx += cos(p.face) * thrust;
        p.vy += sin(p.face) * thrust;
      }
    }
    if (!dash) p.z = Math.max(0, Math.sin(((u.next - age) * PI) / 0.465)) * 25;
    return true;
  }
  if (n === 6 || n === 9) {
    if (!u.slammed && (n === 9 ? end - w.t <= 0.31 : age > 0.27)) {
      p.squash = 0.9;
      u.slammed = true;
      blast(w, p, n === 6 ? 187 : 179, (n === 6 ? 271 : 371) * power);
    }
    p.vx *= n === 9 ? 0.22 : 0.82;
    p.vy *= n === 9 ? 0.22 : 0.82;
    return true;
  }
  if (n === 7) {
    p.roll = 8;
    const r = radial(w, p);
    const [nx, ny] = rimNormal(w, p);
    const outward = nx * p.vx + ny * p.vy;
    if (r + p.rad * 0.65 > w.r && outward > 0 && w.t >= u.next) {
      const rebound = outward * 1.73 + 130 * power;
      p.vx -= rebound * nx;
      p.vy -= rebound * ny;
      p.squash = 1;
      u.next = w.t + 0.29;
      fx(w, "snap", p, 55, 0.35);
    }
    return true;
  }
  if (n === 3 || n === 8 || n === 11) {
    if (n === 8 && age < 0.2 && u.grabs) {
      p.vx += cos(p.face) * dt * 1300;
      p.vy += sin(p.face) * dt * 1300;
    }
    if (n === 3 && end - w.t < 0.42 && !u.slammed) {
      u.slammed = true;
      blast(w, p, 150, 272 * power);
    }
    return true;
  }
  return false;
}
export function fall(w, p, h) {
  if (!p.thrower || p.ult?.flight) return;
  p.vz -= 1370 * h;
  p.z += p.vz * h;
  if (p.z <= 0) {
    if (-p.vz > 164 && radial(w, p) < w.r) {
      bruise(w, p.thrower, p, -p.vz * 0.57, 0, 1, true);
      fx(w, "slam", p, 62, 0.28, 0);
      p.squash = 0.91;
    }
    p.z = 0;
    p.vz = 0;
    p.thrower = null;
  }
}

// A sugar drop can land on any creature on its actual flight path.
export function rainfall(w, dt) {
  for (let i = w.drops.length - 1; i >= 0; i--) {
    const drop = w.drops[i],
      { p, vx, vy, at, end, power } = drop;
    const q = Math.min(1, (w.t - at) / (end - at));
    drop.x += vx * dt;
    drop.y += vy * dt;
    drop.z = (1 - q) * (43 + 110 * q);
    let spent = q >= 1;
    for (const b of w.pets) {
      if (
        b.dead ||
        (b === p && q < 0.4) ||
        Math.abs(drop.z - b.z - 26) > 38 ||
        range(drop, b) > b.rad + 11
      )
        continue;
      const v = norm(vx, vy),
        impulse = v * 0.47 * power;
      push(b, vx * 0.62 * power * thrust(p), vy * 0.62 * power * thrust(p));
      bruise(w, p, b, impulse / b.mass, vx / v, vy / v, true);
      b.roll = 8;
      spent = true;
      break;
    }
    if (spent) {
      if (radial(w, drop) < w.r + 6)
        w.pools.push({
          x: drop.x,
          y: drop.y,
          owner: p,
          r: 47 + 21 * power,
          at: w.t,
          end: w.t + 3.4 * power,
        });
      w.drops.splice(i, 1);
    }
  }
}
