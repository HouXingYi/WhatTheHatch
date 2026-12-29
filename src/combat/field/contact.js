// Impulse resolution is always symmetric. Only the health ledger scales friendly hits.
// Length in arena units, time in seconds, mass relative to a typical animal.
import { limit } from "./ring";
export const norm = Math.hypot;
export const range = (a, b) => norm(a.x - b.x, a.y - b.y);
export const bearing = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
// Sending another body sliding and bruising it are separate outcomes of the
// same hit. Soft, bouncy bodies impart momentum with little local damage.
export const thrust = (p) => 1.06 + 0.162 * (p.card.shove - 3);
// Heavy guardians lower their centre of gravity against a sustained hold.
// Only throws from a hold lose force. Ordinary shoves can still dislodge them.
export const leverage = (target) => (target.boss ? 0.52 : 1);
export function hold(w, src, target, duration) {
  const end = w.t + duration * leverage(target);
  target.gripped = src;
  if (target.boss) target.braced = end + 1.56;
  return end;
}
export function fx(w, type, p, r, d, angle = p.face, x = p.x, y = p.y) {
  w.effects.push({ type, p, r, at: w.t, d, color: p.card.color, angle, x, y });
}
export function push(p, x, y) {
  p.vx += x / p.mass;
  p.vy += y / p.mass;
}
export function shorten(p, speed) {
  const v = norm(p.vx, p.vy);
  if (v > speed) {
    p.vx *= speed / v;
    p.vy *= speed / v;
  }
}
// The harder the sudden speed change, the greater the bruise. A body driving
// forward can brace against its own charge, but rebounds still cost health.
export function bruise(w, src, p, dv, x, y, skill = false) {
  if (dv >= 120 && p.hp > 0) {
    p.last = src;
    p.lastTime = w.t;
  }
  // A chief braces through ordinary contact. Landing a signature or
  // crashing into it mid-cast exposes the softer underside in the windup.
  const exposure = p.boss ? (skill ? 1.29 : 0.87) : 1;
  const strength = dv * p.cushion * exposure * (p.braced > w.t ? 0.61 : 1);
  if (strength <= 92 || p.hp <= 0) return;
  const strike = 1 + 0.182 * (src.card.strike - 3);
  const raw = Math.round(
    Math.min(53, Math.pow((strength - 92) / 54, 1.44) * 2.4) *
      strike *
      src.s.damage,
  );
  const friendly = src.side === p.side;
  // Quantize after the one friendly reduction. A warm star cannot resurrect a KO.
  let amount = friendly ? Math.round(raw / 4) : raw;
  if (!amount) return;
  if (p.shield && p.shield.end > w.t) {
    const guard = p.shield;
    const saved = Math.min(guard.amount, amount);
    guard.src.blocked += saved;
    p.shield = null;
    amount -= saved;
    fx(w, "snap", p, p.rad, 0.25);
  }
  // A transferred bruise is paid from the donor's health directly. Do not
  // invoke another shield, transfer or friendly damage calculation.
  if (amount && p.transfer) {
    const { src: donor, end, amount: cover } = p.transfer;
    p.transfer = null;
    if (donor.hp > 0 && !donor.dead && end > w.t && range(p, donor) <= 268) {
      const shared = Math.min(cover, Math.ceil(amount * 0.65), donor.hp);
      donor.blocked += shared;
      donor.hp -= shared;
      donor.stress = 100 * (1 - donor.hp / donor.s.hp);
      donor.last = src;
      donor.lastTime = w.t;
      donor.flash = 0.16;
      if (friendly) src.friendly += shared;
      else src.damage += shared;
      amount -= shared;
      w.effect("hit", donor, {
        src,
        n: shared,
        x,
        y,
        side: src.side,
        big: false,
        skill: false,
        friendly,
      });
    }
  }
  amount = Math.min(p.hp, amount);
  if (!amount) return;
  p.hp -= amount;
  p.stress = (1 - p.hp / p.s.hp) * 100;
  p.last = src;
  p.lastTime = w.t;
  if (p.ult?.slot === 64 && p.ult.count && amount >= 18) p.ult.hiccup = true;
  if (friendly) {
    src.friendly += amount;
    w.stats.friendlyHits++;
  } else src.damage += amount;
  p.flash = 0.124;
  p.stun = Math.max(p.stun, limit((dv - 98) * 0.00063, 0, 0.33));
  p.squash = Math.max(p.squash, limit(dv / 408, 0.26, 1));
  const big = amount >= 22;
  if (!p.hitLock || big) {
    w.effect("hit", p, {
      src,
      n: Math.ceil(amount),
      x,
      y,
      side: src.side,
      big,
      skill: skill && big,
      friendly,
    });
    p.hitLock = 0.135;
  }
}
export function blast(w, p, r, impulse) {
  fx(w, "blast", p, r, 0.57);
  for (const b of w.pets) {
    if (b === p || b.dead || b.z > 48) continue;
    const d = range(p, b);
    if (d > r + b.rad * 0.4) continue;
    const a = bearing(p, b),
      x = Math.cos(a),
      y = Math.sin(a);
    const force =
      impulse * limit(1 - (d - p.rad - b.rad * 0.6) / r, 0.11, 1.08);
    push(b, x * force * thrust(p), y * force * thrust(p));
    bruise(w, p, b, (force / b.mass) * 0.88, x, y, true);
    b.roll += Math.sin(a * 3) * 6;
  }
}
// Project an overlapping pair apart, then apply one equal and opposite impulse
// along the contact normal. Spin and rapid footprint growth act at the surface.
export function solve(w, a, b, resolve) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const sep = a.rad + b.rad;
  if (
    Math.abs(dx) > sep ||
    Math.abs(dy) > sep ||
    Math.abs(a.z - b.z) > Math.min(78, 0.66 * sep)
  )
    return;
  const d = norm(dx, dy);
  if (d >= sep) return;
  const x = d ? dx / d : 1,
    y = d ? dy / d : 0;
  const sum = 1 / a.mass + 1 / b.mass;
  const depth = ((sep - d) * 0.93) / sum;
  a.x -= (x * depth) / a.mass;
  a.y -= (y * depth) / a.mass;
  b.x += (x * depth) / b.mass;
  b.y += (y * depth) / b.mass;
  if (!resolve) return;
  const ax = a.vx * x + a.vy * y,
    bx = -b.vx * x - b.vy * y;
  const closing = ax + bx + a.expansion + b.expansion;
  const k = a.uid * 6 + b.uid,
    fresh = w.tick >= w.nextHit[k];
  const whirl = fresh ? a.spin + b.spin : 0;
  if (closing <= 0 && !whirl) return;
  const elasticity = Math.max(a.bounce, b.bounce, 0.72);
  const scalar =
    (Math.max(0, closing) * (1 + elasticity) + Math.abs(whirl) * 0.49) / sum;
  const tangent = (a.vx - b.vx) * -y + (a.vy - b.vy) * x;
  const slide = limit(tangent * 0.11, -52, 52) + whirl;
  const tx = x * scalar - (y * slide) / sum,
    ty = y * scalar + (x * slide) / sum;
  // Blend their spring response by each animal's inward surface speed,
  // so both members of a head-on charge contribute to the bounce.
  const va = Math.max(0, ax) + a.expansion + Math.abs(a.spin);
  const vb = Math.max(0, bx) + b.expansion + Math.abs(b.spin);
  const kick = (thrust(a) * va + thrust(b) * vb) / (va + vb || 1);
  const impulse = norm(tx, ty) * kick;
  // Deflections alter momentum without silently deleting impact damage.
  // A gate hit takes the pre-contact centre-of-mass velocity. Compute it
  // before applying either impulse so the result cannot depend on seat order.
  const gate =
    fresh && (a.ult?.slot === 54 || b.ult?.slot === 54)
      ? {
          vx: (a.vx * a.mass + b.vx * b.mass) / (a.mass + b.mass),
          vy: (a.vy * a.mass + b.vy * b.mass) / (a.mass + b.mass),
        }
      : null;
  const impactA = receive(w, a, b, -tx * kick, -ty * kick, impulse, bx, fresh);
  const impactB = receive(w, b, a, tx * kick, ty * kick, impulse, ax, fresh);
  if (
    gate &&
    ((a.ult?.slot === 54 && a.ult.hit === b && a.ult.hitAt === w.t) ||
      (b.ult?.slot === 54 && b.ult.hit === a && b.ult.hitAt === w.t))
  ) {
    a.vx = b.vx = gate.vx;
    a.vy = b.vy = gate.vy;
  }
  const speed = Math.max(closing, Math.abs(whirl) * 0.7);
  if (!fresh || speed < 104) return;
  w.nextHit[k] = w.tick + 12;
  w.stats.hits++;
  w.stats.biggest = Math.max(w.stats.biggest, speed);
  a.contacts++;
  b.contacts++;
  a.roll = limit(a.roll + slide * 0.041, -14, 14);
  b.roll = limit(b.roll - slide * 0.048, -14, 14);
  const impact = norm(tx, ty);
  const hard = impact >= 265;
  if (hard) {
    fx(
      w,
      "slam",
      ax >= bx ? a : b,
      limit(impact * 0.19, 60, 143),
      0.33,
      Math.atan2(y, x),
      a.x + x * a.rad,
      a.y + y * a.rad,
    );
    w.stats.smashes++;
  }
  const special = !!(a.ult || b.ult);
  // An animal can tense its muscles on a frontal lunge. Tangled, tumbling
  // bodies and those being tossed have no such advantage.
  const brace = (p, dot) => (p.drive && dot > 0 ? 0.79 : 1);
  const pounce = (src, dst, dot) => {
    const u = src.ult;
    if (!u || !u.leapt || u.hit || dot <= 0) return 1;
    if (u.slot === 53 && dst.side === src.side) return 1;
    if (u.slot !== 53 && u.slot !== 34 && u.slot !== 75) return 1;
    u.hit = dst;
    return 0.7 + 0.58 * u.power;
  };
  bruise(
    w,
    b,
    a,
    ((impactA * impact) / a.mass) * brace(a, ax) * pounce(b, a, bx),
    -x,
    -y,
    special,
  );
  bruise(
    w,
    a,
    b,
    ((impactB * impact) / b.mass) * brace(b, bx) * pounce(a, b, ax),
    x,
    y,
    special,
  );
  if (speed > 220) {
    a.squash = Math.max(0.48, a.squash);
    b.squash = Math.max(0.48, b.squash);
  }
}

// First-contact moves respond to the direction and actual normal impulse at
// impact. Neither the renderer nor the actor's current AI target can trigger one.
function receive(w, p, b, jx, jy, j, incoming, fresh) {
  const u = p.ult;
  if (!u || !fresh || u.hit || incoming < 35 || j < 70 || b.z > 45) {
    push(p, jx, jy);
    return 1;
  }
  const s = u.slot;
  const frontal = Math.cos(bearing(p, b) - u.dir) > 0.3;
  const active =
    ((s === 2 || s === 13 || s === 14 || s === 50 || s === 54 || s === 70) &&
      frontal) ||
    s === 41 ||
    s === 68 ||
    s === 76;
  const lock = s === 50 || s === 54 || s === 70 || s === 76 || s === 68;
  if (
    !active ||
    (lock && (b.side === p.side || b.gripped || b.ult?.flight || p.z > 45))
  ) {
    push(p, jx, jy);
    return 1;
  }
  const x = jx / j,
    y = jy / j,
    k = u.power;
  if (s === 2) {
    u.hitAt = w.t;
    const sign = Math.sin(bearing(p, b) - u.dir) > 0 ? 1 : -1;
    push(b, sign * y * j * 0.87 * k, -sign * x * j * 0.87 * k);
    push(p, jx * 0.6, jy * 0.6);
    return 0.86;
  }
  u.hit = b;
  u.hitAt = w.t;
  fx(w, "snap", p, p.rad + 24, 0.35);
  switch (s) {
    case 13: {
      const ratio = Math.min(1, (140 + 160 * k) / j);
      push(p, jx * (1 - ratio), jy * (1 - ratio));
      return 1;
    }
    case 14: {
      const caught = Math.min(355 * k, j * 0.83 * k);
      push(p, jx - x * caught, jy - y * caught);
      push(b, -x * caught, -y * caught);
      return 0.82;
    }
    case 41: {
      const shock = (195 + 120 * k) * thrust(p);
      push(p, jx + x * shock, jy + y * shock);
      push(b, -x * shock, -y * shock);
      return 0.75;
    }
    case 54: {
      u.holdUntil = hold(w, p, b, 0.25 + 0.22 * k);
      return 0.74;
    }
    case 50:
    case 70:
    case 76: {
      if (b.mass > 0.61 + 1.15 * k) break;
      const direction =
        Math.atan2(y, x) + (s === 76 ? 1.52 : s === 70 ? 0.44 : 0);
      const v = s === 76 ? 259 : Math.min(610, 149 + incoming * 0.72);
      push(
        b,
        jx + Math.cos(direction) * v * b.mass * k,
        jy + Math.sin(direction) * v * b.mass * k,
      );
      b.thrower = p;
      b.vz = s === 76 ? 375 : 488;
      b.z = 59;
      b.stun = Math.max(b.stun, 0.23);
      push(p, jx * 0.28, jy * 0.28);
      fx(w, "throw", p, 88, 0.45, direction, b.x, b.y);
      return s === 50 ? 1 : 0.58;
    }
  }
  push(p, jx, jy);
  return 1;
}
