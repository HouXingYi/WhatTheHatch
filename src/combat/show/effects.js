import { props } from "./props";
import { createToons } from "./toons";
import { entry } from "./poses";
import { routines } from "./routines";
import { marks } from "./marks";
const { PI, sin, cos, abs, min, max, hypot, atan2 } = Math;
const teal = [0.21, 1, 0.93],
  coral = [1, 0.42, 0.38],
  gold = [1, 0.86, 0.21],
  WHITE = [1, 1, 1];
const clamp = (n, max = 1) => min(max, Math.max(0, n));
// Keep eyes and expressions visible in the steep V19 spectator camera.
// A full over-the-shoulder turn is reserved for brief spins and dashes.
const yawOf = (p) =>
  cos(p.face) * 1.17 - Math.max(-1, Math.min(1, p.x / 182)) * 0.2;
const smoothAngle = (from, to, rate) =>
  from + rate * atan2(sin(to - from), cos(to - from));
const SIZES = [
  119, 116, 116, 119, 123, 111, 114, 111, 118, 116, 122, 118, 118, 109, 120,
  116, 114, 119,
];
function bodySize(n, slot) {
  if (SIZES[n]) return SIZES[n];
  if (slot > 76) return 141;
  const longBody =
    slot < 7 ||
    (slot >= 13 && slot <= 18) ||
    (slot >= 49 && slot <= 55) ||
    (slot >= 62 && slot <= 66);
  return longBody ? 127 : 116;
}
const finishTurn = (progress) => 2 * Math.PI * clamp(progress);

// The score, health and motion are read-only. Pose history is presentation-only
// and keyed by fighter object (so the same specimen may appear on both teams).
export function createShow(api) {
  const { R3, c, X, Y, display, ellipse, options } = api,
    { cache, draw: mesh } = R3;
  props(R3);
  const toon = createToons(api);
  const act = routines(api);
  function groundMesh(key, p, r, yaw, arena, altitude = 3) {
    mesh(key, p.x, altitude, p.y, r, yaw, 1, 0, 0, 0, arena.r);
  }
  function actor(w, p, time, dt, qte, scene, dim) {
    const n = p.card.n,
      pose = display(p),
      m = cache[p.form],
      ult = p.ult;
    const k = ult?.n,
      age = ult ? w.t - ult.at : 0,
      speed = hypot(p.vx, p.vy);
    const mine = qte?.p === p,
      engaged = mine || p === scene.f?.p;
    const light = engaged ? dim : dim * -0.82;
    const deathTime = w.t - (p.time ?? w.t);
    if (p.dead && deathTime > 0.8) return;
    const slot = p.card.slot;
    const size = bodySize(n, slot) * p.scale;
    const yaw = yawOf(p) * (mine ? 0.68 : 1);
    const step = max(0, w.t - (pose.prevT ?? w.t));
    pose.prevT = w.t;
    pose.yaw = smoothAngle(pose.yaw ?? yaw, yaw, clamp(dt * 15));
    const gait = clamp(speed / 115),
      bounce = Math.abs(sin(w.t * 9 + p.phase));
    let lean =
      Math.max(-0.17, min(0.17, -p.vx * 0.00087)) +
      0.021 * sin(4 * time + p.phase);
    let stretch = 1 + 0.024 * sin(time * 3.7 + p.phase) - 0.27 * p.squash;
    let scale = size * (1 + 0.15 * p.squash),
      h = p.z + gait * bounce * 7;
    let action = gait * 0.13 + clamp(p.swing * 4) * 0.4;
    let facing = pose.yaw;
    let color = p.side ? coral : teal,
      glow = light;
    let bob = 0;
    pose.twist = ((pose.twist || 0) + step * p.roll) * Math.exp(-5 * step);
    lean += clamp(abs(pose.twist), 0.43) * Math.sign(pose.twist);
    if (p.dead) {
      const b = deathTime;
      if (p.reason === "hp") {
        h = max(0, 54 - 95 * b);
        scale *= max(0.001, 1 - 1.7 * b);
        lean += min(1.47, b * 6);
      } else {
        h += 73 + 245 * b - 760 * b * b;
        scale *= 1 - b;
        lean += b * 7;
        bob = b * 0.71;
      }
    } else {
      if (ult) {
        const peak = clamp(age * 6) * clamp((ult.end - w.t) * 5),
          launch = sin(clamp(age / 0.32) * PI);
        glow += 0.28 * peak;
        action = 0.72;
        switch (k) {
          case 0:
            facing += age * 14;
            lean = 0.154 * sin(11 * age);
            stretch += 0.08 * cos(15 * age);
            break;
          case 1:
            facing += age * 10;
            h += 9 * abs(sin(age * 9));
            action = 0.48 + 0.37 * cos(28 * age);
            break;
          case 2:
            lean = sin(7 * age) * 0.22;
            stretch += 0.11 * peak;
            action = 0.23 + 0.21 * cos(18 * age);
            facing *= 0.64;
            break;
          case 3:
            lean += 0.1 * sin(13 * age);
            action = 0.74 - 0.32 * cos(18 * age);
            stretch += 0.13 * sin(11 * age);
            break;
          case 4:
            facing = (1.45 * p.vx) / (speed || 1);
            lean -= 0.24 * Math.sign(p.vx);
            action = 1;
            stretch += 0.08 * cos(age * 30);
            h += 9 * abs(sin(age * 17));
            break;
          case 5:
            action = 0.61 - 0.36 * cos(age * 20);
            h += 13 * abs(sin(age * 11));
            stretch += 0.16 * sin(age * 22);
            break;
          case 6:
            stretch +=
              0.28 * launch - 0.1 * sin(age * 19) * Math.exp(-age * 1.6);
            facing *= 0.55;
            action = 0.5;
            lean += sin(age * 8) * peak * 0.07;
            break;
          case 7:
            action = 1;
            stretch += 0.07 * sin(age * 23);
            lean += sin(age * 13) * 0.32;
            h += 10 * abs(cos(age * 9));
            break;
          case 8:
            facing += 0.56 * sin(age * 17);
            action = 0.15 + 0.74 * launch;
            lean += 0.25 * sin(age * 11);
            break;
          case 9:
            facing *= 0.44;
            stretch -= peak * (0.32 + 0.046 * sin(age * 7));
            lean = peak * 0.46;
            action = 0.07;
            break;
          case 10:
            action = 0.48 + 0.52 * launch;
            facing += Math.PI * 2 * clamp(age * 1.49);
            lean -= 0.25 * peak;
            stretch += 0.19 * launch - 0.15 * peak;
            break;
          case 11:
            action = 0.67 + 0.31 * sin(age * 12);
            lean += 0.19 * sin(age * 10);
            stretch += 0.21 * launch;
            break;
          case 12:
            // Tap out the same bell rhythm that marked the countdown.
            facing = 0.32 * sin(age * 14);
            lean += 0.16 * sin(age * 23);
            action = 0.54 + 0.46 * cos(22 * age);
            stretch += 0.11 * cos(21 * age);
            h += 7 * abs(sin(11 * age));
            break;
          case 13:
            facing *= 0.56;
            action = 0.15;
            lean += 0.1 * sin(9 * age) - 0.31 * peak * clamp((age - 1.03) * 5);
            stretch -= 0.12 * peak;
            h += abs(sin(((age - 0.17) * PI) / 0.34)) * 6;
            break;
          case 14:
            facing *= 0.55;
            lean += 0.09 * sin(age * 11);
            action = 0.46 + 0.38 * launch;
            stretch -= 0.2 * peak;
            scale *= 1 + 0.1 * peak;
            break;
          case 15:
            facing *= 0.48;
            lean = -0.18 * sin(6 * age);
            action = 0.37 + 0.4 * launch;
            h += 12 * peak;
            stretch += (0.1 * sin(age * 13) - 0.05) * peak;
            break;
          case 16:
            if (ult.mate) {
              action = 0.82 + 0.18 * sin(16 * age);
              facing += 0.38 * sin(22 * age);
              stretch -= 0.19 * clamp(age / 0.75);
            } else if (ult.flung) {
              stretch += 0.16 * sin(clamp((age - 0.77) / 0.32) * PI);
            }
            break;
          case 17:
            facing = 1.17 * cos(ult.dir);
            if (!ult.leapt) {
              h += 12 * abs(sin((PI * age) / 0.15));
              stretch -= 0.26 * clamp(age / 0.3);
            } else {
              const l = sin(PI * clamp((age - 0.3) / 0.37));
              action = 0.5 + 0.5 * l;
              lean += 0.17 * l;
              h += 18 * l;
              stretch += 0.22 * l;
            }
            break;
          default: {
            const t = clamp(age / Math.max(0.01, ult.end - ult.at));
            const body = entry(slot, t);
            const lock = slot > 76 ? 0.19 : 0.43;
            facing += peak * body.yaw * lock;
            // Rolled poses return to standing at the end of their own beat.
            // Do not interpolate a half-turn backwards during contact.
            let turn = body.roll;
            if (slot === 33)
              facing = pose.yaw + finishTurn((age - 0.12) / 0.82);
            else if (slot === 52) turn = -finishTurn(age / 0.56);
            else if (slot === 61)
              turn =
                PI * clamp(age / 0.22) +
                0.42 * sin(age * 10) +
                PI * clamp((age - 0.98) / 0.29);
            else if (slot === 69) turn = finishTurn(age / 0.26);
            else if (slot === 73)
              turn = -PI * clamp(age / 0.48) - PI * clamp((age - 1.06) / 0.32);
            if (!options.reduced) lean += turn;
            stretch += (body.stretch - 1) * peak;
            action = body.action;
            h -= body.bob * peak * 0.64;
            scale *= 1 + (body.scale - 1) * peak * 0.42;
            break;
          }
        }
        if (k >= 18) {
          if ((slot === 34 || slot === 35 || slot === 53) && ult.leapt)
            groundMesh(
              "streak",
              p,
              86 * clamp(speed / 410),
              atan2(p.vx, p.vy),
              w,
              3.2,
            );
          if (slot === 69 && ult.braked)
            groundMesh("crater", p, p.rad * 1.68 * peak, 0, w);
          if (slot === 73 && ult.count === 0)
            groundMesh(
              p.side ? "bullseye" : "ourTarget",
              ult.aim,
              67 + 6 * cos(14 * age),
              age,
              w,
            );
          if (slot === 64 && !ult.hiccup)
            groundMesh(
              "chime",
              p,
              196 * clamp((age % 0.74) / 0.66) * peak,
              age,
              w,
              2.76,
            );
        }
        if (k === 12) {
          const wave = (age * 1.65) % 1;
          groundMesh(
            "chime",
            p,
            (34 + wave * (ult.radius - 34)) * peak,
            age,
            w,
            2.8,
          );
        }
        if (k === 14) groundMesh("crater", p, 1.31 * peak * p.rad, 0, w);
        if (k === 16 && ult.mate)
          groundMesh("lid", p, 1.42 * peak * p.rad, age * 7, w);
        if (k === 17 && ult.leapt && speed > 218)
          groundMesh(
            "streak",
            p,
            86 * clamp(speed / 460),
            atan2(p.vx, p.vy),
            w,
            3.2,
          );
        if (k === 4 || k === 5)
          groundMesh(
            "speedWake",
            p,
            80 * clamp(speed / 300),
            atan2(p.vx, p.vy),
            w,
            3.2,
          );
        if (k === 0) mesh("vortex", p.x, h + 7, p.y, 120 * peak, -age * 13);
        if (k === 9 || k === 6)
          groundMesh("crater", p, 1.9 * peak * p.rad, 0, w);
        if (k === 10)
          groundMesh(
            p.side ? "bullseye" : "ourTarget",
            ult.aim || p,
            92 + sin(w.t * 14) * 8,
            -w.t,
            w,
          );
      }
      if (p.jet > 0)
        groundMesh(
          "streak",
          p,
          82 * clamp(p.jet * 5),
          atan2(p.vx, p.vy),
          w,
          3.2,
        );
      if (p.winding || mine) {
        const mash = mine && qte.kind === "mash",
          pulse = mash ? clamp(1 - (qte.ms - (qte.last || -500)) / 150) : 0;
        const effort = mash ? clamp(qte.n / qte.cut[3]) : 0.45;
        color = p.side ? coral : gold;
        glow += 0.27 + 0.13 * cos(time * 12);
        lean += 0.048 * sin(30 * time);
        stretch -= 0.08 + 0.12 * pulse;
        action = 0.48 + 0.35 * effort + 0.16 * sin(15 * time);
        scale *= 1 + 0.14 * effort + 0.097 * pulse;
        if (n === 4) {
          facing += 0.37 * sin(8 * time);
          h += 7 * abs(sin(time * 18));
          action = 1;
        } else if (n === 5 || n === 10) stretch -= 0.19 * effort;
        else if (n === 0) facing += 0.75 * sin(8 * time);
        else if (n === 6) stretch += 0.1 * effort;
      }
      if (p.boss && p.braced > w.t) {
        const weight = clamp((p.braced - w.t) * 4);
        if (!options.reduced) {
          stretch -= 0.16 * weight;
          lean *= 1 - 0.72 * weight;
          scale *= 1 + 0.06 * weight;
          h = p.z + (h - p.z) * (1 - 0.72 * weight);
        }
        if (!p.winding) {
          color = gold;
          glow += 0.28 * weight;
        }
        groundMesh("crater", p, 1.64 * p.rad * weight, 0, w);
      }
      const ground = clamp(p.rad * 1.19, 100);
      mesh(
        "shadow",
        p.x + 5,
        2,
        p.y + 5,
        ground * (1.07 - clamp(p.z / 500, 0.45)),
        0,
        1,
        0,
        0,
        0,
        w.r,
      );
      mesh(
        "pad" + p.side,
        p.x,
        3.16,
        p.y,
        ground * (1 - clamp(p.z / 710, 0.3)),
        0,
        1,
        0,
        0,
        0,
        0,
        w.r,
        0,
        0,
        WHITE,
        min(0, light),
      );
    }
    // Rotate about the centre of mass, not the feet. Compensate the fixed
    // presentation pitch from the V19 vertex transform.
    if (!options.reduced && pose.flungAt != null) {
      const spin = clamp((w.t - pose.flungAt) / 0.49);
      facing += 2 * PI * (1 - (1 - spin) ** 2);
      if (spin === 1) delete pose.flungAt;
    }
    const u = scale / m.span,
      center = u * m.center * stretch;
    const pivotX = sin(lean) * center,
      pivotY = (1 - cos(lean)) * center;
    const az = -sin(facing) * pivotX;
    const x = p.x * (1 + bob) + cos(facing) * pivotX;
    const y = p.y * (1 + bob) + az * 0.925 - pivotY * 0.38;
    const height = h + pivotY * 0.925 + az * 0.38;
    mesh(
      p.form,
      x,
      height + 4,
      y,
      u,
      facing,
      stretch,
      lean,
      0,
      time,
      clamp(action),
      gait,
      p.flash * 3.9,
      0.026 + max(0, glow) * 0.032,
      color,
      glow,
    );
    pose.drawY = Y(p, h + center + 5);
    pose.h = h;
    pose.size = scale;
    pose.speed = speed;
    if (p.dead) return;
    if (k === 2) {
      const open = clamp(min(age, ult.end - w.t) * 7);
      const py = h + center * 1.52 + 49 * open;
      mesh("sunshade", p.x, py, p.y - 15, 71 * open, w.t, 0.84, lean * 0.55);
      mesh(
        "ball",
        p.x,
        py + 29 * open,
        p.y - 15,
        6.5 * open,
        0,
        1.4,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        [1, 0.4, 0.36],
      );
    }
  }
  // Keep bars close to their owner; prefer clear space above a crowded
  // opponent to covering our fighter's face. Hysteresis prevents flicker.
  const bars = [];
  function life(w, p, qte) {
    const pose = display(p),
      width = 74,
      hx = X(p) - width / 2;
    let best = Infinity,
      hy = Y(p) + p.rad * 0.57,
      slot = 0;
    const top = max(pose.drawY - 0.51 * pose.size - 17, 62);
    const ground = Y(p) + p.rad * 0.57;
    for (let i = 0; i < 4; i++) {
      const y = [ground, top, ground + 21, top - 21][i];
      let penalty = [0, 8, 15, 23][i] + (i === pose.barSlot ? -6 : 0);
      if (p.z > 48 && i % 2) penalty += 90;
      if (p === qte?.p && i % 2) penalty += 17;
      for (const v of w.pets) {
        if (v.dead || v === p) continue;
        const body = display(v);
        const overlapX = 38 + min(72, body.size * 0.39) - abs(v.x - p.x);
        if (overlapX <= 0) continue;
        const overlapY = body.size * 0.34 + 10 - abs(body.drawY - y - 5);
        if (overlapY > 0) penalty += 12 + min(overlapX, overlapY) * 1.75;
      }
      for (const b of bars)
        if (abs(hx - b.hx) < 83 && abs(y - b.hy) < 20) penalty += 75;
      if (penalty < best) {
        best = penalty;
        hy = y;
        slot = i;
      }
    }
    pose.barSlot = slot;
    pose.hy = hy;
    pose.hx = hx;
    bars.push(pose);
    c.save();
    c.globalAlpha = qte && qte.p !== p ? 0.59 : best > 46 ? 0.61 : 0.98;
    c.translate(hx, hy);
    c.fillStyle = "#fff";
    c.fillRect(-5, -5, width + 10, 20);
    c.fillStyle = "#27223e";
    c.fillRect(-3, -3, width + 6, 16);
    c.fillStyle = p.side ? "#ff545d" : "#1eded0";
    c.fillRect(0, 0, width * clamp(p.hp / p.s.hp), 10);
    c.fillStyle = "#251d4280";
    for (let i = 1; i < 4; i++) c.fillRect((i * width) / 4, 0, 1.8, 10);
    c.restore();
  }
  let outroClock = 0;
  function draw(w, time, dt, qte, scene, dim) {
    if (w.done) {
      outroClock += dt;
      w = { ...w, t: w.t + outroClock };
    } else outroClock = 0;
    for (const puddle of w.pools) {
      const t = clamp(min(w.t - puddle.at, puddle.end - w.t) * 6);
      groundMesh("syrup", puddle, puddle.r * t, puddle.at, w, 1.1);
    }
    for (const p of w.pets) {
      const cast = p.ult;
      if (cast?.flung) {
        const loser = display(cast.flung);
        if (loser.spinSource !== cast) {
          loser.spinSource = cast;
          loser.flungAt = w.t;
        }
      }
    }
    for (const p of w.pets) actor(w, p, time, dt, qte, scene, dim);
    for (const p of w.pets)
      if (!p.dead && hypot(p.x, p.y / (w.aspect || 1)) > w.r - 38)
        ellipse(
          X(p),
          Y(p),
          p.rad * 1.22,
          p.rad * 0.81,
          null,
          "#ff3d50",
          4 + sin(time * 24) * 2,
        );
    // Paint the telegraphed floor and projectiles below the card effects
    // and life bars. The QTE reticle is always the topmost foreground.
    marks(api, w);
    for (const p of w.pets) if (!p.dead) act(p, w.t, w);
    toon(w, qte);
    bars.length = 0;
    for (const p of w.pets) if (!p.dead) life(w, p, qte);
  }
  // One callout per victim, biased away from the point of contact. Keep the
  // slot for the lifetime of the hit so strings never jump when an older one fades.
  const labels = [];
  const popup = new WeakMap();
  function damage(fx, qte) {
    labels.length = 0;
    for (const hit of fx) {
      const p = hit.p;
      if (hit.type !== "hit" || !hit.big || p.dead || labels.length >= 4)
        continue;
      const friendly = hit.src?.side === p.side;
      const radius = friendly ? 70 : 39;
      let item = popup.get(hit);
      if (!item) {
        const x = min(
          782 - radius,
          max(radius + 18, X(hit.at) + (hit.dir?.[0] || 0) * 44),
        );
        let y = Y(hit.at, 143);
        for (let i = 0; i < 4 && y > 90; i++) {
          if (
            !labels.some(
              (l) => abs(l.x - x) < radius + l.radius + 4 && abs(l.y - y) < 38,
            )
          )
            break;
          y -= 39;
        }
        item = { x, y: max(y, 73), radius };
        popup.set(hit, item);
      }
      labels.push(item);
      const t = clamp(hit.age / hit.d);
      c.save();
      c.globalAlpha = min(1, (1 - t) * 3.5) * (qte ? 0.56 : 1);
      api.label(
        item.x,
        item.y - 35 * t,
        (friendly ? "误伤 " : "") + "−" + Math.round(hit.n),
        friendly ? 27 : 32,
        friendly ? "#fff6ac" : "#fffaf2",
        friendly ? "#a73730" : "#aa1b48",
        6,
      );
      c.restore();
    }
  }
  return { draw, damage };
}
