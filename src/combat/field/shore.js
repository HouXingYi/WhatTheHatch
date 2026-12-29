// Shore species 002–029. Contact responders (umbrella, signal and tail)
// are resolved in contact.js using the velocity at the moment of impact.
import { bearing, fx, range, push } from "./contact";
import { zone, missile } from "./zones";
import {
  trigger,
  offset,
  near,
  along,
  lateral,
  ground,
  strike,
  pulse,
  sweep,
  drive,
  slow,
  stop,
  budget,
  warm,
  cushion,
  rivals,
  snap,
} from "./motion";
import { ally } from "./role-actions";
import { radial, project } from "./ring";
const { sin, cos, PI } = Math;
export const weakFriend = (w, p) => ally(w, p, (_, a, b) => b.hp / b.s.hp) || p;
export const edgeFriend = (w, p) =>
  ally(w, p, (world, a, b) => -radial(world, b)) || p;
const agileFriend = (w, p) =>
  ally(w, p, (_, a, b) => -Math.hypot(b.vx, b.vy)) || p;
const strongest = (g) => 8 + g * 3;
export function covers(w, p, u, b) {
  u.mate = b;
  if (b !== p) u.dir = p.face = bearing(p, b);
}
function fence(w, p, u, kind, length) {
  const center = offset(p, u.dir, 77);
  const side = u.dir + PI / 2;
  zone(w, p, kind, offset(center, side, -length), 11, u.end - w.t, {
    to: offset(center, side, length),
    angle: u.dir,
  });
}
function shells(w, p, u, age) {
  if (u.count >= 3 || age < 0.12 + 0.3 * u.count) return true;
  const frost = u.slot === 4;
  if (frost && u.target && !u.target.dead) {
    const theta = bearing(p, u.target) - p.face;
    p.face += Math.atan2(sin(theta), cos(theta)) * 0.37;
  }
  const theta = p.face + (frost ? 0 : (u.count - 1) * 0.115);
  missile(
    w,
    p,
    frost ? "ice" : "puff",
    offset(p, theta, p.rad * 0.95),
    theta,
    frost ? 21 : 33,
    (frost ? 318 : 436) * (0.6 + u.power * 0.4),
    frost ? 1.12 : 0.74,
  );
  u.count++;
  p.swing = 0.27;
  if (!frost) push(p, -66 * cos(theta), -66 * sin(theta));
  return true;
}
export const shore = {
  2: { duration: 1.96, mass: 1.67, grow: 0.27, tick: stop },
  3: {
    duration: 1.9,
    mass: 1.37,
    start(w, p, u) {
      zone(w, p, "brake", offset(p, u.dir, 85), 49, 1.9);
    },
    tick: stop,
  },
  4: { duration: 1.22, tick: shells },
  5: {
    duration: 0.98,
    armor: 0.74,
    tick(w, p, u, t) {
      if (t >= 0.38 && trigger(u)) {
        fx(w, "blast", p, 161, 0.4);
        near(w, p, p, 160, (b, d, a) => strike(w, p, b, a, 89, 427 - 1.13 * d));
      }
      return false;
    },
  },
  6: {
    duration: 1.14,
    start(w, p, u) {
      const b =
        ally(
          w,
          p,
          (_, a, v) =>
            -radial(w, v) -
            (0.7 * (v.x * v.vx + v.y * v.vy)) / (radial(w, v) || 1),
        ) || p;
      covers(w, p, u, b);
      const dir = Math.atan2(b.y, b.x);
      zone(w, p, "fern", offset(b, dir, -35), 55, 2.1, {
        to: offset(b, dir, 54 + u.grade * 23),
        angle: dir,
      });
    },
  },
  7: {
    duration: 1.98,
    armor: 0.74,
    start(w, p, u) {
      const b = weakFriend(w, p);
      covers(w, p, u, b);
      if (b === p) cushion(w, p, b, strongest(u.grade));
      else if (!b.transfer || b.transfer.amount <= strongest(u.grade))
        b.transfer = { src: p, amount: strongest(u.grade), end: u.end };
    },
    tick(w, p, u) {
      if (u.mate && u.mate !== p && u.mate.transfer?.src !== p) u.mate = null;
      return false;
    },
  },
  9: {
    duration: 1.14,
    mass: 0.79,
    start(w, p, u) {
      const b = ally(w, p, (_, a, v) => range(p, v) - v.cd * 160) || p;
      covers(w, p, u, b);
      if (b.cd > 0) {
        b.cd = Math.max(0, b.cd - 1.08 * u.power);
        p.boosts++;
      }
    },
  },
  11: {
    duration: 1.72,
    start(w, p, u) {
      fence(w, p, u, "net", 86 + u.grade * 24);
    },
  },
  12: {
    duration: 1.42,
    start(w, p, u) {
      for (let i = -3; i <= 3; i++)
        missile(
          w,
          p,
          "droplet",
          offset(p, u.dir, 29),
          u.dir + i * 0.29,
          14,
          450,
          1.36,
        );
    },
  },
  13: { duration: 1.89, mass: 1.13, tick: stop },
  14: {
    duration: 1.74,
    armor: 0.68,
    mass: 0.4,
    tick(w, p, u, t) {
      if (!u.hit && t > 1.52 && trigger(u)) pulse(w, p, p, 87, 83, 0);
      return false;
    },
  },
  15: {
    duration: 1.4,
    start(w, p, u) {
      const b = edgeFriend(w, p);
      covers(w, p, u, b);
      const dir = Math.atan2(-b.y, -b.x);
      const start = offset(b, dir, -62);
      zone(w, p, "tideway", start, 82, 1.1, {
        to: offset(b, dir, Math.max(125, radial(w, b))),
        angle: dir,
      });
      push(p, 166 * cos(dir) * u.power, 166 * sin(dir) * u.power);
    },
  },
  16: {
    duration: 2,
    mass: 1.52,
    start(w, p, u) {
      fence(w, p, u, "wafer", 92);
    },
    tick: stop,
  },
  17: {
    duration: 1.31,
    start(w, p, u) {
      const points = p.trail;
      for (let i = 0; i < 3; i++) {
        const foot = points[2 * i] || offset(p, u.dir, -(2 - i) * 65);
        zone(w, p, "bolt", foot, 67, 1.29, { trigger: w.t + 0.34 + 0.24 * i });
      }
    },
  },
  18: {
    duration: 1.03,
    start(w, p, u) {
      const b = edgeFriend(w, p);
      covers(w, p, u, b);
      if (b.ult?.flight || b.carry) return;
      const angle = Math.atan2(-b.y, -b.x);
      b.thrower = null;
      b.vz = 0;
      b.carry = {
        src: p,
        end: w.t + 0.54,
        at: w.t,
        height: 85,
        vx: cos(angle) * 210 * u.power,
        vy: sin(angle) * 210 * u.power,
      };
      if (b !== p) p.hugs++;
    },
  },
  19: {
    duration: 0.82,
    start(w, p, u) {
      covers(w, p, u, weakFriend(w, p));
      cushion(w, p, u.mate, strongest(u.grade));
    },
  },
  20: {
    duration: 1.35,
    grow: 0.32,
    mass: 0.71,
    armor: 0.55,
    start(w, p, u) {
      u.flight = 1.06;
      const landing = project(
        w,
        p.x + p.vx * 0.39 + 83 * cos(u.dir),
        p.y + p.vy * 0.39 + 83 * sin(u.dir),
        38,
      );
      p.vx = (landing.x - p.x) / 0.65;
      p.vy = (landing.y - p.y) / 0.65;
      p.thrower = null;
    },
    tick(w, p, u, t) {
      p.z =
        t < 0.68
          ? 125 * sin((t * PI) / 0.68)
          : t < 1.06
            ? 59 * sin(((t - 0.68) * PI) / 0.38)
            : 0;
      if ((t >= 0.68 && !u.count) || (t >= 1.06 && u.count === 1)) {
        u.count++;
        pulse(w, p, p, 173, u.count === 1 ? 381 : 277, 241);
        p.squash = 0.95;
      }
      return true;
    },
  },
  25: { duration: 1.13, mass: 0.64, tick: shells },
  26: {
    duration: 1.02,
    start(w, p, u) {
      p.face = u.dir + PI;
    },
    tick(w, p, u, t) {
      if (t >= 0.38 && trigger(u)) {
        sweep(w, p, u.dir, 195, PI / 2, 504, 205);
        drive(p, u.dir + PI, 92);
      }
      return true;
    },
  },
  27: {
    duration: 1.23,
    tick(w, p, u, t) {
      if (t >= 0.54 && trigger(u)) {
        sweep(w, p, u.dir, 288, 0.69, 462, 175);
        push(p, -98 * cos(u.dir), -98 * sin(u.dir));
      }
      return true;
    },
  },
  28: {
    duration: 1.37,
    start(w, p, u) {
      zone(w, p, "snow", snap(p), 63, 2.75, { to: offset(p, u.dir, 351) });
      drive(p, u.dir, 228 * u.power);
    },
  },
  29: {
    duration: 0.94,
    tick(w, p, u, t) {
      if (t < 0.3) {
        push(p, 14 * cos(u.dir), 14 * sin(u.dir));
        return true;
      }
      if (t < 0.55 && !u.hit) {
        const b = rivals(w, p, 139).find(
          (v) => along(p, v, u.dir) > 0 && Math.abs(lateral(p, v, u.dir)) < 56,
        );
        if (b) {
          u.hit = b;
          u.hitAt = w.t;
          strike(w, p, b, u.dir, 155, 446);
          p.swing = 0.29;
        }
      }
      return true;
    },
  },
};
