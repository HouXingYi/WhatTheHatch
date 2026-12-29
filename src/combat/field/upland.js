// Paired species 064–076. Keep ally transport separate from throws.
import { bearing, range, push, fx } from "./contact";
import { zone } from "./zones";
import {
  trigger,
  snap,
  offset,
  near,
  along,
  lateral,
  strike,
  pulse,
  drive,
  slow,
  budget,
  warm,
  rivals,
  stop,
} from "./motion";
import { ally, refill, lure } from "./role-actions";
import { radial, project, rimNormal } from "./ring";
import { covers, edgeFriend } from "./shore";
const { sin, cos, PI, abs } = Math;

function purr(w, p, u) {
  const living = w.pets.filter(
    (b) => !b.dead && b !== p && b.side === p.side && b.hp > 0,
  );
  const patients = living.length ? living : [p];
  const weak = patients
    .filter((b) => b.hp < b.s.hp && range(p, b) < 196)
    .sort((a, b) => a.hp / a.s.hp - b.hp / b.s.hp);
  if (!weak.length && !u.warmed && patients.every((b) => b.hp === b.s.hp)) {
    const b = patients.find((b) => range(p, b) < 196);
    if (b) {
      warm(w, p, b, Math.min(budget(u, b, p), 12));
      u.warmed = true;
    }
  } else if (!u.warmed && weak.length) {
    let pool = budget(u, weak[0], p) / 2;
    weak.forEach((b, i) => {
      pool -= refill(w, p, b, Math.ceil(pool / (weak.length - i)));
    });
  }
}

export const upland = {
  64: {
    duration: 1.61,
    mass: 0.66,
    tick(w, p, u, t) {
      if (!u.hiccup && u.count < 2 && t >= 0.2 + u.count * 0.74) {
        purr(w, p, u);
        u.count++;
      }
      return stop(p);
    },
  },
  65: {
    duration: 1.92,
    mass: 1.89,
    armor: 0.82,
    start(w, p, u) {
      const b = edgeFriend(w, p);
      covers(w, p, u, b);
      const [nx, ny] = rimNormal(w, b);
      u.aim =
        b === p
          ? project(w, p.x * 0.49, p.y * 0.49, 53)
          : project(w, b.x + nx * 96, b.y + ny * 96, 39);
    },
    tick(w, p, u, t) {
      if (t < 0.54 && range(p, u.aim) > 11) {
        const d = range(u.aim, p),
          a = bearing(p, u.aim);
        drive(p, a, Math.min(415 * u.power, d * 8) * 0.33, 0.66);
      } else slow(p, 0.63);
      if (
        !u.count &&
        u.mate !== p &&
        !u.mate.dead &&
        range(p, u.mate) < p.rad + u.mate.rad + 9
      ) {
        p.hugs++;
        u.count++;
      }
      return true;
    },
  },
  66: {
    duration: 1.37,
    start(w, p, u) {
      u.flight = 0.93;
      p.thrower = null;
      drive(p, u.dir, 244);
    },
    tick(w, p, u, t) {
      p.z =
        t < 0.44
          ? 126 * sin((t * PI) / 0.44)
          : t < 0.93
            ? 121 * sin(((t - 0.44) * PI) / 0.49)
            : 0;
      if (t >= 0.44 && !u.first) {
        u.first = snap(p);
        zone(w, p, "moon", p, 139, 0.93);
        pulse(w, p, p, 139, 160, 173);
        drive(p, u.dir, 207, 0.12);
      } else if (t >= 0.93 && trigger(u)) {
        zone(w, p, "moon", p, 139, 0.44);
        pulse(w, p, p, 139, 161, 178);
        near(w, p, p, 139, (b) => {
          if (range(b, u.first) > 139) return;
          const side = lateral(u.first, b, u.dir) > 0 ? 1 : -1;
          strike(w, p, b, u.dir + (side * PI) / 2, 375, 151);
        });
      }
      return true;
    },
  },
  67: {
    duration: 1.46,
    tick(w, p, u, t) {
      if (u.count < 2 && t >= 0.1 + u.count * 0.51) {
        for (let i = 0; i < 4; i++) {
          const a = u.dir + (i * PI) / 2 + (u.count * PI) / 4;
          zone(w, p, "shoot", offset(p, a, u.count ? 145 : 92), 42, 0.6, {
            angle: a,
            trigger: w.t + 0.34,
          });
        }
        u.count++;
        p.squash = 0.83;
      }
      return false;
    },
  },
  68: {
    duration: 1.98,
    armor: 0.73,
    tick(w, p, u) {
      const b = u.hit;
      if (
        b &&
        !b.dead &&
        u.count < 2 &&
        w.t >= u.hitAt + 0.045 + u.count * 0.17
      ) {
        if (range(p, b) < 144 && p.hp > 0) {
          strike(w, p, b, bearing(p, b), 74, 273);
          p.swing = 0.18;
        }
        u.count++;
      }
      return false;
    },
  },
  69: {
    duration: 1.91,
    armor: 0.71,
    start(w, p, u) {
      drive(p, u.dir, 121, 1);
    },
    tick(w, p, u, t) {
      if (t < 0.26) {
        p.roll = 11;
        return true;
      }
      if (!u.braked) {
        u.braked = true;
        fx(w, "slam", p, 83, 0.36);
      }
      slow(p, 0.76 - 0.39 * u.power);
      return true;
    },
  },
  70: { duration: 1.96, mass: 0.66, tick: stop },
  71: {
    duration: 1.29,
    mass: 0.31,
    armor: 0.68,
    tick(w, p, u, t) {
      if (t >= 0.16 && trigger(u)) {
        u.radius = 154 + u.grade * 31;
        for (const b of rivals(w, p, u.radius)) {
          if (!b.ult && !b.winding && !b.drive)
            b.cd = Math.max(0.68, b.cd + 0.53);
        }
      }
      return false;
    },
  },
  72: {
    duration: 1.47,
    mass: 0.43,
    tick(w, p, u, t) {
      if (u.count < 3 && t >= [0.14, 0.42, 0.79][u.count]) {
        const end = u.count === 2;
        const a = u.dir + (end ? 0 : u.count === 0 ? 0.75 : -0.75);
        u.aim = offset(p, a, end ? 113 : 86);
        pulse(w, p, u.aim, end ? 84 : 68, end ? 247 : 109, end ? 335 : 231);
        p.swing = 0.2;
        u.count++;
        if (end) {
          drive(p, u.dir, 158);
          p.squash = 1;
        }
      }
      return true;
    },
  },
  73: {
    duration: 1.43,
    start(w, p, u) {
      const b =
        rivals(w, p).sort(
          (a, b) => Math.hypot(a.vx, a.vy) - Math.hypot(b.vx, b.vy),
        )[0] || p;
      u.aim = project(w, b.x, b.y, 48);
      u.flight = 0.52;
      p.thrower = null;
      p.vx = (u.aim.x - p.x) / 0.47;
      p.vy = (u.aim.y - p.y) / 0.47;
    },
    tick(w, p, u, t) {
      if (t < 0.52) p.z = 167 * sin((t * PI) / 0.52);
      else if (trigger(u)) {
        p.z = 0;
        p.squash = 0.94;
        slow(p, 0.03);
        fx(w, "slam", p, 70, 0.34);
        const b = rivals(w, p, 89)[0];
        if (b) {
          u.hit = b;
          u.hitAt = w.t;
          strike(w, p, b, bearing(p, b), 184, 435);
        }
      }
      return true;
    },
  },
  74: {
    duration: 0.97,
    mass: 0.74,
    start(w, p, u) {
      const b = ally(w, p, (_, a, v) => range(p, v)) || p;
      const a = u.dir + PI / 2;
      const clearance = (d) =>
        Math.max(radial(w, offset(b, a, d)), radial(w, offset(p, a, d)));
      const side = clearance(166) < clearance(-166) ? 1 : -1;
      u.mate = b;
      u.dir = side > 0 ? a : a + PI;
      if (b.ult?.flight || b.carry || b.thrower) return;
      const vx = cos(u.dir) * 233 * u.power,
        vy = sin(u.dir) * 278 * u.power;
      b.carry = { src: p, at: w.t, end: w.t + 0.61, height: 41, vx, vy };
      if (b !== p) {
        p.hugs++;
        drive(p, u.dir, 185 * u.power);
      }
    },
  },
  76: {
    duration: 1.84,
    mass: 1.3,
    armor: 0.81,
    start(w, p, u) {
      u.radius = 217;
      lure(w, p, u, 1);
    },
    tick: stop,
  },
};
