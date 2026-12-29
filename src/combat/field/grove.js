// Grove species 033–048. A shrinking contact cylinder changes who can
// squeeze through a gap. Healing paws and snow remain at their actual drop sites.
import { bearing, range, fx, push } from "./contact";
import { zone } from "./zones";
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
  budget,
  warm,
  rivals,
} from "./motion";
import { ally } from "./role-actions";
import { radial, project } from "./ring";
import { covers, edgeFriend, weakFriend } from "./shore";
const { sin, cos, PI, abs } = Math;

export const grove = {
  33: {
    duration: 1.17,
    mass: 0.69,
    armor: 0.71,
    tick(w, p, u, t) {
      const sweep = (t - 0.12) * (0.72 + 0.28 * u.power);
      u.angle = u.dir + 2 * PI * Math.min(1, Math.max(0, sweep / 0.82));
      if (!u.hit && sweep >= 0 && sweep <= 0.82) {
        near(w, p, p, 161, (b, d, a) => {
          if (!u.hit && cos(a - u.angle) > 0.956) {
            u.hit = b;
            u.hitAt = w.t;
            strike(w, p, b, a + PI / 2, 501, 218);
          }
        });
      }
      return true;
    },
  },
  34: {
    duration: 0.99,
    mass: 0.17,
    armor: 0.43,
    tick(w, p, u, t) {
      if (t < 0.34) slow(p, 0.72);
      else if (!u.leapt) {
        u.leapt = true;
        drive(p, u.dir, 590 * u.power);
      }
      return true;
    },
  },
  35: {
    duration: 1.03,
    armor: 0.59,
    start(w, p, u) {
      const [a, b] = rivals(w, p);
      if (!a) return;
      u.aim = b
        ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
        : offset(a, u.dir + PI / 2, 62);
      p.face = u.dir = bearing(p, u.aim);
    },
    tick(w, p, u, t) {
      if (t < 0.14) return true;
      if (!u.leapt) {
        u.leapt = true;
        drive(p, u.dir, 561 * (0.65 + u.power * 0.35));
      }
      if (t < 0.69)
        near(w, p, p, 99, (b) => {
          if (abs(along(p, b, u.dir)) > 46 || u.left === b || u.right === b)
            return;
          const key = lateral(p, b, u.dir) > 0 ? "right" : "left";
          if (!u[key]) {
            u[key] = b;
            strike(w, p, b, bearing(p, b), 123, 326);
          }
        });
      return true;
    },
  },
  36: {
    duration: 1.47,
    start(w, p, u) {
      u.solo = !ally(w, p, () => 0);
      u.reserve = { done: false };
      u.budget = budget(u, u.solo ? p : null, p);
      drive(p, u.dir, 160);
    },
    tick(w, p, u, t) {
      if (u.count < 3 && t >= u.count * 0.38) {
        const i = u.count++;
        const mark = offset(p, u.dir + PI / 2, (i % 2 ? 1 : -1) * 22);
        zone(w, p, "paw", offset(mark, u.dir + PI, 32), 47, 2, {
          reserve: u.reserve,
          solo: u.solo,
          amount:
            Math.round((u.budget * (i + 1)) / 3) -
            Math.round((u.budget * i) / 3),
        });
      }
      if (u.solo && t >= 1.02 && !u.back) {
        u.back = true;
        drive(p, bearing(p, u.origin), 286);
      }
      return false;
    },
  },
  37: {
    duration: 1.08,
    mass: 0.53,
    tick(w, p, u, t, dt) {
      if (t >= 0.34 && t <= 0.76)
        near(w, p, p, 223, (b) => {
          const a = lateral(p, b, u.dir),
            d = along(p, b, u.dir);
          if (d < 0 || d > 185 || abs(a) > 188) return;
          const force = -Math.sign(a) * dt * 1820 * u.power;
          push(b, -sin(u.dir) * force, cos(u.dir) * force);
        });
      if (t >= 0.76 && trigger(u)) fx(w, "slam", p, 101, 0.29);
      return true;
    },
  },
  38: {
    duration: 0.84,
    tick(w, p, u, t) {
      if (t >= 0.22 && t <= 0.58 && !u.hit) {
        const b = w.pets
          .filter(
            (b) =>
              b !== p &&
              ground(b) &&
              range(p, b) < 166 &&
              along(p, b, u.dir) > 41 &&
              abs(lateral(p, b, u.dir)) < 82,
          )
          .sort((a, b) => range(p, a) - range(p, b))[0];
        if (b) {
          u.hit = b;
          u.hitAt = w.t;
          strike(w, p, b, u.dir, 526, 175);
          slow(p, 0.5);
        }
      }
      return true;
    },
  },
  41: {
    duration: 1.69,
    armor: 0.72,
    start(w, p, u) {
      drive(p, u.dir, 233);
    },
  },
  42: {
    duration: 1.31,
    start(w, p, u) {
      const b = edgeFriend(w, p);
      covers(w, p, u, radial(w, b) > radial(w, p) ? b : p);
      u.aim = u.mate === p ? project(w, p.x * 0.38, p.y * 0.38, 61) : p;
    },
    tick(w, p, u, t, dt) {
      const b = u.mate;
      if (!b || b.dead || b.ult?.flight || b.z > 46 || t < 0.14 || t > 0.74)
        return false;
      const d = range(b, u.aim);
      if (d > 64) {
        const a = bearing(b, u.aim),
          f = Math.min(d * 8, 1180) * dt * u.power;
        push(b, f * cos(a), f * sin(a));
        if (trigger(u) && b !== p) p.hugs++;
      }
      return false;
    },
  },
  43: {
    duration: 0.92,
    mass: 0.42,
    armor: 0.73,
    tick(w, p, u, t) {
      if (t >= 0.37 && trigger(u)) {
        near(w, p, p, 158, (b) => {
          const d = along(p, b, u.dir),
            s = lateral(p, b, u.dir);
          if (d < -15 || d > 145) return;
          strike(
            w,
            p,
            b,
            u.dir - Math.sign(s) * 1.34,
            209,
            abs(s) < 42 ? 397 : 245,
          );
        });
        fx(
          w,
          "slam",
          p,
          94,
          0.36,
          u.dir,
          p.x + cos(u.dir) * 79,
          p.y + sin(u.dir) * 79,
        );
      }
      return true;
    },
  },
  44: {
    duration: 1.02,
    armor: 0.62,
    mass: 0.41,
    start(w, p, u) {
      const b =
        ally(w, p, (_, a, b) => {
          const out = (b.x * b.vx + b.y * b.vy) / (radial(w, b) || 1);
          return out > 51 || b.z > 16 ? -out - b.z * 4 : Infinity;
        }) || p;
      covers(w, p, u, b);
      slow(b, 1 - Math.min(0.35, 0.25 + u.grade * 0.025));
      if (b === p && p.card.stability < 4) p.stun = 0;
      if (b !== p) p.hugs++;
    },
  },
  45: {
    duration: 1.51,
    armor: 0.65,
    start(w, p, u) {
      const b = u.target;
      u.aim = b ? project(w, b.x, b.y, 34) : u.origin;
      u.flight = 1.25;
      p.thrower = null;
      p.vx = (u.aim.x - p.x) / 0.36;
      p.vy = (u.aim.y - p.y) / 0.36;
    },
    tick(w, p, u, t) {
      const next = 0.38 + 0.29 * u.count;
      if (u.count < 4 && t >= next) {
        p.z = 0;
        slow(p, 0.17);
        pulse(w, p, p, 82, 48, 227);
        u.count++;
        p.squash = 0.6;
      } else if (u.count < 4)
        p.z =
          (u.count ? 46 : 105) *
          sin((PI * (next - t)) / (u.count ? 0.29 : 0.38));
      return true;
    },
  },
  46: {
    duration: 1.61,
    armor: 0.52,
    mass: 0.61,
    start(w, p, u) {
      u.flight = 0.99;
      p.thrower = null;
      slow(p, 0.12);
    },
    tick(w, p, u, t) {
      p.z = t < 0.12 || t >= 0.99 ? 0 : 141 * sin(((t - 0.12) * PI) / 0.87);
      if (u.count < 2 && t >= 0.26 + u.count * 0.35) {
        const r = u.count ? 168 : 98;
        const pieces = Math.round(4 + 6 * u.power);
        for (let i = 0; i < pieces; i++) {
          const a = u.dir + (i * 2 * PI) / pieces + u.count * 0.35;
          zone(w, p, "hail", offset(p, a, r), 37, 0.6, {
            z: 148,
            angle: a,
            trigger: w.t + 0.4,
          });
        }
        u.count++;
      }
      return true;
    },
  },
  48: {
    duration: 1.21,
    start(w, p, u) {
      const b = weakFriend(w, p);
      covers(w, p, u, b);
      const amount = budget(u, b, p);
      warm(w, p, b, b.hp === b.s.hp ? Math.min(amount, 12) : amount);
    },
  },
};
