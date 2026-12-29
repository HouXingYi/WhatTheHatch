// Paired species 049–062. Locks are exclusive and only attach to grounded
// enemies. No move looks up another animal's species or type for an advantage.
import { bearing, fx, range, push, hold } from "./contact";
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
  drive,
  slow,
  cushion,
  rivals,
  stop,
} from "./motion";
import { project, limit } from "./ring";
import { isolated } from "./steering";
import { covers, weakFriend } from "./shore";
const { sin, cos, PI, abs } = Math;
const eligible = (b) => !b.gripped && !b.ult?.flight && !b.carry;

export const twins = {
  49: {
    duration: 1.42,
    tick(w, p, u, t, dt) {
      if (t > 0.18 && t <= 1.0) {
        for (const b of rivals(w, p, 223)) {
          const f = along(p, b, u.dir),
            s = lateral(p, b, u.dir);
          if (
            f < 25 ||
            abs(s) < 27 ||
            abs(s) > 177 ||
            b.ult?.flight ||
            b.gripped
          )
            continue;
          const a = bearing(b, p),
            j = dt * (1090 + Math.min(225, f)) * u.power;
          push(b, cos(a) * j, sin(a) * j);
          push(p, -cos(a) * j * 0.56, -sin(a) * j * 0.56);
        }
      }
      return true;
    },
  },
  50: { duration: 1.73, mass: 1.86, tick: stop },
  51: {
    duration: 1.04,
    tick(w, p, u, t) {
      if (u.count < 3 && t >= 0.12 + u.count * 0.24) {
        const o = offset(p, u.dir, 82 + u.count * 53);
        u.aim = o;
        u.count++;
        fx(w, "snap", p, 51, 0.24, u.dir, o.x, o.y);
        for (const b of rivals(w, p, 257))
          if (range(b, o) < 67) strike(w, p, b, u.dir, 106, 271);
      }
      return true;
    },
  },
  52: {
    duration: 1.22,
    armor: 0.65,
    mass: 0.54,
    start(w, p, u) {
      u.flight = 0.56;
      p.thrower = null;
      const d = Math.min(264, u.target ? range(p, u.target) + 84 : 151);
      u.aim = project(w, p.x + d * cos(u.dir), p.y + d * sin(u.dir), 36);
      drive(p, bearing(p, u.aim), range(p, u.aim) / 0.5, 0.15);
    },
    tick(w, p, u, t) {
      p.z = t < 0.56 ? 143 * sin((t * PI) / 0.56) : 0;
      if (t >= 0.56 && trigger(u)) {
        slow(p, 0.24);
        near(w, p, p, 195, (b) => {
          if (along(p, b, u.dir) < 0) strike(w, p, b, u.dir + PI, 477, 242);
        });
        fx(w, "slam", p, 81, 0.29);
      }
      return true;
    },
  },
  53: {
    duration: 1.15,
    armor: 0.53,
    start(w, p, u) {
      const list = rivals(w, p);
      u.target = list.find((b) => isolated(w, b)) || list[0];
      if (u.target) u.dir = p.face = bearing(p, u.target);
    },
    tick(w, p, u, t) {
      if (t < 0.29) slow(p, 0.66);
      else if (!u.leapt) {
        u.leapt = true;
        drive(p, u.dir, 586 * (0.6 + u.power * 0.4));
      }
      return true;
    },
  },
  54: {
    duration: 1.85,
    mass: 0.84,
    tick(w, p, u, t, dt) {
      const b = u.hit;
      if (b && b.gripped === p) {
        if (w.t > u.holdUntil || !ground(b) || p.z > 46 || b.ult?.flight) {
          b.gripped = null;
          return true;
        }
        const a = bearing(p, b);
        const f = dt * limit((range(p, b) - p.rad - b.rad) * 33, -602, 1500);
        push(p, cos(a) * f, sin(a) * f);
        push(b, -cos(a) * f, -sin(a) * f);
      } else slow(p, 0.93);
      return true;
    },
  },
  55: {
    duration: 1.26,
    armor: 0.79,
    tick(w, p, u, t) {
      if (u.count < 3 && t >= 0.15 + u.count * 0.3) {
        const a = u.dir - (u.count === 2 ? 0.48 : 0);
        drive(p, a, 235 * u.power);
        near(w, p, p, 180, (b) => {
          const f = along(p, b, a),
            s = lateral(p, b, a);
          if (f > 12 && f < 130 && abs(s) < 148 && s < 148 - u.count * 23)
            strike(w, p, b, a, 261, 169);
        });
        u.count++;
      }
      p.z = t >= 0.15 && t <= 1.05 ? 21 * abs(sin(((t - 0.15) * PI) / 0.3)) : 0;
      return true;
    },
  },
  56: {
    duration: 1.74,
    start(w, p, u) {
      const b = weakFriend(w, p);
      covers(w, p, u, b);
      const ink = zone(w, p, "ink", b, 81 + u.grade * 19, 1.74);
      b.shelter = ink;
      if (!w.pets.some((v) => v !== b && !v.dead && v.side === p.side))
        cushion(w, p, b, 9 + u.grade);
    },
  },
  59: {
    duration: 1.81,
    armor: 0.68,
    mass: 0.4,
    start(w, p, u) {
      const [a, b] = rivals(w, p, 307).filter(eligible);
      u.target = a;
      u.second = b || p;
      if (a) {
        u.holdUntil = hold(w, p, a, u.end - w.t);
        if (b) hold(w, p, b, u.end - w.t);
        u.rest = 178 - 19 * u.grade;
      }
    },
    tick(w, p, u, t, dt) {
      const a = u.target,
        b = u.second;
      if (!a) return false;
      if (
        w.t >= u.holdUntil ||
        !ground(a) ||
        !ground(b) ||
        a.ult?.flight ||
        b.ult?.flight ||
        range(a, b) > 438
      ) {
        if (a.gripped === p) a.gripped = null;
        if (b.gripped === p) b.gripped = null;
        u.target = null;
        u.second = null;
        fx(w, "snap", p, 54, 0.26);
        return false;
      }
      const d = range(a, b);
      if (d <= u.rest) return false;
      const theta = bearing(a, b),
        x = cos(theta),
        y = sin(theta);
      const tension =
        limit(
          (d - u.rest) * 23 + 7 * ((b.vx - a.vx) * x + (b.vy - a.vy) * y),
          0,
          1640,
        ) * dt;
      push(a, x * tension, y * tension);
      push(b, -x * tension, -y * tension);
      return false;
    },
  },
  61: {
    duration: 1.31,
    armor: 0.81,
    start(w, p, u) {
      u.flight = 1.2;
      p.thrower = null;
      u.aim = offset(p, u.dir, 116);
    },
    tick(w, p, u, t) {
      const sweep = 0.5 - 0.5 * cos(Math.min(1, t / 1.2) * PI * 2);
      const arc = offset(u.origin, u.dir, sweep * 210);
      p.vx = 0.43 * p.vx + 0.57 * (arc.x - p.x) * 26;
      p.vy = 0.43 * p.vy + 0.57 * (arc.y - p.y) * 26;
      p.z = t >= 1.2 ? 0 : 112 * abs(cos((t * PI) / 0.6));
      if (u.count < 2 && t >= 0.3 + 0.6 * u.count) {
        const a = u.dir + u.count * PI;
        pulse(w, p, offset(p, a, 23), 88, 135, 304);
        u.count++;
      }
      return true;
    },
  },
  62: {
    duration: 1.44,
    start(w, p, u) {
      for (let i = 0; i < 2; i++)
        missile(
          w,
          p,
          "bamboo",
          offset(p, u.dir, 157 - i * 51),
          u.dir,
          21,
          0,
          1.44,
          { index: i },
        );
    },
    tick(w, p, u, t) {
      if (t > 0.34 && trigger(u)) {
        missile(
          w,
          p,
          "bamboo",
          offset(p, u.dir, 53),
          u.dir,
          21,
          422 * u.power,
          0.97,
          { index: 2 },
        );
        push(p, -80 * cos(u.dir), -80 * sin(u.dir));
      }
      return true;
    },
  },
};
