// The wild guardian and its recruit use the same tell. Larger footprints
// and an extra phase belong to the challenge, never to rarity or star rank.
import { bearing, range, fx, push } from "./contact";
import { project } from "./ring";
import {
  trigger,
  snap,
  offset,
  near,
  lateral,
  along,
  drive,
  slow,
  strike,
  pulse,
  rivals,
  ground,
} from "./motion";
import { zone } from "./zones";
const { sin, cos, PI, abs } = Math;

export const guardians = {
  77: {
    duration: 1.97,
    mass: 0.65,
    start(w, p, u) {
      const list = rivals(w, p);
      const radius = p.boss ? 97 : 83;
      // Lock true positions at the warning, never follow a dodging body.
      u.trigger = w.t + 0.7;
      u.vents = [];
      for (let i = 0; i < (p.boss ? 3 : 1); i++) {
        const b = list[i] || list[0] || offset(p, u.dir, 96);
        const pos = project(w, b.x, b.y, 28);
        const at = u.trigger + i * 0.3;
        u.vents.push(zone(w, p, "vent", pos, radius, 1.85, { trigger: at }));
      }
      u.aim = u.vents[0];
    },
    tick(w, p, u, t) {
      if (t >= 1.48 && trigger(u)) pulse(w, p, p, 139, 203, 228);
      slow(p, 0.78);
      return true;
    },
  },
  78: {
    duration: 1.65,
    armor: 0.81,
    start(w, p, u) {
      u.range = p.boss ? 432 : 294;
      u.arc = p.boss ? 1.21 : 0.93;
      u.width = p.boss ? 102 : 73;
      u.trigger = w.t + 0.8;
    },
    tick(w, p, u, t, dt) {
      if (w.t < u.trigger) {
        near(w, p, p, u.range, (b, d, a) => {
          if (d > 89 && cos(a - u.dir) >= cos(u.arc))
            push(b, -cos(a) * 814 * dt, -sin(a) * 814 * dt);
        });
      } else if (trigger(u)) {
        for (const b of w.pets) {
          if (b === p || !ground(b)) continue;
          const ahead = along(p, b, u.dir);
          if (
            ahead < 0 ||
            ahead > u.range ||
            abs(lateral(p, b, u.dir)) > u.width + b.rad * 0.2
          )
            continue;
          strike(w, p, b, u.dir, p.boss ? 573 : 422, p.boss ? 318 : 212);
        }
        fx(w, "blast", p, u.width, 0.4, u.dir);
      }
      slow(p, 0.86);
      return true;
    },
  },
  79: {
    duration: 1.51,
    armor: 0.71,
    start(w, p, u) {
      const dest = offset(p, u.dir, p.boss ? 416 : 248);
      u.aim = project(w, dest.x, dest.y, 51);
      u.dir = p.face = bearing(u.origin, u.aim);
      u.width = p.boss ? 83 : 56;
      u.trigger = w.t + 0.95;
    },
    tick(w, p, u, t) {
      if (t >= 0.18 && !u.leapt) {
        u.leapt = true;
        drive(p, u.dir, Math.min(684, range(p, u.aim) * 2.27), 0.07);
      }
      if (w.t >= u.trigger && trigger(u)) {
        const length = range(u.origin, u.aim);
        for (const b of w.pets) {
          const d = along(u.origin, b, u.dir);
          if (
            b === p ||
            !ground(b) ||
            d < 0 ||
            d > length ||
            abs(lateral(u.origin, b, u.dir)) > u.width
          )
            continue;
          strike(w, p, b, u.dir, p.boss ? 312 : 143, p.boss ? 351 : 319);
        }
        fx(w, "snap", p, u.width, 0.27, u.dir, u.aim.x, u.aim.y);
      }
      if (t > 0.59 && t < 0.79) slow(p, 0.63);
      return t < 0.75;
    },
  },
  80: {
    duration: 1.84,
    mass: 0.6,
    start(w, p, u) {
      u.range = p.boss ? 442 : 258;
      u.dir += PI;
      u.arc = p.boss ? 0.71 : 0.42;
      u.trigger = w.t + 1.06;
      u.radius = p.boss ? u.range : 0;
      u.met = new Set();
    },
    tick(w, p, u, t, dt) {
      const winding = w.t < u.trigger;
      const previous = u.radius;
      if (winding) {
        u.origin = snap(p);
        if (p.boss) u.radius = u.range * (1 - t / 1.06);
      } else u.radius = u.range * Math.min(1, (w.t - u.trigger) / 0.52);
      if ((!winding || p.boss) && w.t - u.trigger < 0.54) {
        for (const b of w.pets) {
          if (b === p || !ground(b) || u.met.has(b)) continue;
          const a = bearing(u.origin, b);
          if (cos(a - u.dir) > cos(u.arc)) continue;
          const d = range(u.origin, b);
          if (winding) {
            if (abs(d - u.radius) < 59)
              push(b, -cos(a) * 1030 * dt, -sin(a) * 1030 * dt);
          } else if (
            d >= Math.min(previous, u.radius) - b.rad &&
            d <= u.radius + b.rad
          ) {
            u.met.add(b);
            strike(w, p, b, a, p.boss ? 436 : 388, p.boss ? 316 : 177);
          }
        }
      }
      if (!winding && trigger(u)) fx(w, "blast", p, u.range, 0.54);
      slow(p, 0.84);
      return true;
    },
  },
};
