// Effects follow live actors, including missed connections and interrupted saves.
// A second instance of any move can be playing simultaneously on the other team.
import { bell, heart, paw, storm } from "./role-flourish";
import {
  ink,
  lemon,
  white,
  place,
  oval,
  shape,
  flare,
  clamp,
  sides,
} from "./ink";
const { sin, cos, PI, hypot, atan2, min, max } = Math;
const purple = "#9053e4",
  orange = "#ff9d3c";

function cable(c, x, y, u, v, t) {
  const l = hypot(u - x, v - y),
    a = atan2(v - y, u - x);
  if (l < 38) return;
  place(c, x, y, a, 1, () => {
    const cord = new Path2D();
    const droop = (cos(a) > 0 ? 1 : -1) * min(35, 10 + (305 - l) * 0.15);
    const at = (q) => 2 * q * (1 - q) * droop;
    cord.moveTo(12, 0);
    cord.quadraticCurveTo(l * 0.5, droop, l - 15, 0);
    shape(c, cord, null, ink, 12);
    shape(c, cord, null, l > 269 ? "#ff9154" : "#72ff99", 7);
    for (let i = 0; i < 3; i++) {
      const q = (i / 3 + t * 1.8) % 1;
      oval(c, 12 + (l - 27) * q, at(q), 5, 4, white, null);
    }
    place(c, l - 23, 0, 0, 0.96, () => {
      shape(c, "M-9 -10 H6 V10 H-9 Q-16 0 -9 -10Z", white, ink, 3);
      shape(c, "M6 -7 H14 V7 H6Z", orange, ink, 3);
    });
  });
}
function embrace(c, x, y, u, v, t, grabbing) {
  const l = hypot(u - x, v - y),
    a = atan2(v - y, u - x);
  place(c, x, y, a, 1, () => {
    const r = max(l, 36);
    for (const s of sides) {
      const arm = new Path2D();
      arm.moveTo(6, s * 14);
      const width = s * (47 + 5 * sin(t * 11));
      arm.bezierCurveTo(28, width, r * 0.77, width, r, s * 29);
      shape(c, arm, null, ink, 18);
      shape(c, arm, null, grabbing ? "#cc78f6" : "#715887", 12);
      shape(c, arm, null, grabbing ? "#ffc4fb" : "#c99bbb", 3);
      place(c, r, s * 29, -s * 0.8, 0.41, () => {
        if (!grabbing) {
          paw(c);
          return;
        }
        shape(
          c,
          "M-38 -10 Q-24 -48 28 -28 L6 -10 L41 0 Q26 43 -21 28 Q-38 21 -38 -10",
          "#fc6548",
          ink,
          6,
        );
      });
    }
  });
}
function loop(c, x, y, r, a, d, tint, n) {
  c.beginPath();
  c.arc(x, y, r, a, a + d);
  c.lineWidth = n;
  c.strokeStyle = tint;
  c.stroke();
}

export function roleFx({ c, X, Y, P, display, options, label }) {
  const tilt = sin(P),
    reduced = options.reduced;
  return function draw(p, t) {
    const u = p.ult,
      n = u?.n;
    if (
      !p.star &&
      !p.taunt &&
      !p.boost &&
      !p.jet &&
      !p.shield &&
      !(n >= 12 && n < 18)
    )
      return;
    const x = X(p),
      y = display(p).drawY,
      base = Y(p);
    c.save();
    c.lineJoin = c.lineCap = "round";
    // Status marks live on the recipient even after the caster's pose ends.
    if (p.star) flare(c, x + 31, y - 38, 1 + 0.18 * sin(t * 12), 0);
    if (p.shield) {
      place(c, x - 38, y - 32, 0, 0.62, () => {
        shape(c, "M0 -26 L22 -17 Q24 16 0 27 Q-24 16 -22 -17Z", "#65eacd", ink);
        shape(c, "M0 -18 L14 -12 Q14 8 0 17Z", white, null);
      });
    }
    if (p.taunt) {
      const b = p.taunt.src;
      if (!b.dead) {
        const dx = X(b) - x,
          dy = display(b).drawY - y;
        const d = hypot(dx, dy);
        if (d > 87)
          place(c, x, y, atan2(dy, dx), 1, () => {
            const phase = (t * 3) % 1;
            for (let i = 0; i < 2; i++)
              place(c, 37 + (d - 73) * (i + phase) * 0.5, 0, 0, 1, () => {
                shape(c, "M-8 -9 L3 0 L-8 9", null, "#b34525", 11);
                shape(c, "M-8 -9 L3 0 L-8 9", null, lemon, 6);
              });
          });
        label(x + 27, y - 41, "!", 29, lemon, "#b14117", 6);
      }
    }
    if (p.boost) {
      // A single cloud travels from the panda to the recipient, then follows
      // until the actual boosted charge starts (possibly before arrival).
      const source = p.boost.src;
      const leg =
        source.ult?.n === 15 && !source.dead
          ? clamp((t - source.ult.at) / 0.34)
          : 1;
      const cx = leg === 1 ? x : X(source) + (x - X(source)) * leg;
      const cy =
        leg === 1
          ? y
          : display(source).drawY +
            (y - display(source).drawY) * leg -
            48 * sin(leg * PI);
      place(c, cx + 19 * leg, cy - 64 + 4 * sin(13 * t), 0.17, 0.6, () =>
        storm(c, t),
      );
    }
    if (p.jet > 0) {
      place(c, x, y, atan2(p.vy * tilt, p.vx), 1, () => {
        for (const i of sides)
          place(c, -65, i * 29, 0, 0.8, () => {
            shape(
              c,
              "M-58 -4 L-18 -13 L-25 -3 L23 -2 L-31 13 L-23 4Z",
              lemon,
              purple,
              4,
            );
          });
      });
    }
    if (!(n >= 12 && n < 18)) {
      c.restore();
      return;
    }
    const a = t - u.at,
      mate = u.mate && !u.mate.dead ? u.mate : null;
    c.globalAlpha *= clamp(min(a, u.end - t) * 8);
    if (n === 12) {
      const beat = sin(a * 24);
      place(c, x - 38, y - 37 + beat * 4, beat * 0.29, 0.51, () =>
        bell(c, beat),
      );
      const r = 0.91 + ((a * 2) % 1);
      for (const s of sides) {
        const arc = (s === -1 ? PI : 0) - 0.49;
        loop(c, x, y, 48 * r, arc, 0.98, "#ae5023", 7);
        loop(c, x, y, 48 * r, arc, 0.98, lemon, 4);
      }
    }
    if (n === 13 && mate) {
      const v = display(mate).drawY,
        b = X(mate);
      if (mate !== p) cable(c, x, y + 15, b, v + 15, a);
      else loop(c, x, base - 23, 51, 0.05, PI, "#33cf88", 8);
      place(c, x - 41, y - 36, -0.1, 0.95, () => {
        shape(c, "M-22 -10 H21 V-5 H26 V5 H21 V10 H-22Z", white, "#0f513f", 3);
        for (let i = 0; i < 4; i++) {
          c.fillStyle = i < u.count ? "#15d279" : "#cedad9";
          c.fillRect(i * 10 - 19, -7, 8, 14);
        }
      });
      const q = (a / 0.34) % 1;
      if (a > 0.17 && !u.reserve) {
        place(c, b + 28, v - 25 - 36 * q, 0.15, 0.28 + 0.21 * sin(q * PI), () =>
          heart(c),
        );
        flare(c, b - 32, v - 6 - 32 * q, 0.46, t);
      }
    }
    if (n === 14) {
      if (mate)
        embrace(c, x, y + 10, X(mate), display(mate).drawY + 10, t, false);
      else
        for (const s of sides)
          place(c, x + s * 44, base - 10, s * 0.28, 0.5, () => paw(c));
      for (const s of sides) {
        const q = (a * 1.41 + (s + 1) * 0.25) % 1;
        place(
          c,
          (x + (mate ? X(mate) : x)) * 0.5 + s * 24,
          y - 30 - q * 51,
          0.21 * s,
          0.49 * sin(PI * q),
          () => heart(c),
        );
      }
    }
    if (n === 15 && mate && !reduced) {
      for (const i of sides) flare(c, x + 36 * i, y - 6 - a * 40, 0.56, t);
    }
    if (n === 16) {
      if (mate) embrace(c, x, y + 9, X(mate), display(mate).drawY + 9, t, true);
      const body = u.flung && !u.flung.dead ? u.flung : mate || p;
      const spin = u.flung ? 1 : 0,
        r = spin ? 56 : 48;
      for (const s of sides) {
        const angle = a * (spin ? 17 : 11) + s * PI * 0.5;
        const cx = X(body),
          cy = display(body).drawY;
        loop(c, cx, cy, r, angle, 1.77, "#8b367c", 10);
        loop(c, cx, cy, r, angle, 1.77, "#ffe1ab", 5);
        flare(c, cx + r * cos(angle), cy + r * sin(angle), 0.7, a);
      }
    }
    if (n === 17) {
      place(c, x, y, atan2(sin(u.dir) * tilt, cos(u.dir)), 1, () => {
        if (!u.leapt) {
          for (const i of sides)
            place(c, -42, i * 28, PI / 2, 0.33, () => paw(c, false));
        } else {
          for (const i of sides)
            place(c, -37, 29 * i, 0.13 * i, 1, () => {
              shape(c, "M-68 5 L3 -6 L24 4 Z", lemon, orange, 3);
              shape(c, "M-87 -12 L-28 -15 L-4 -10Z", white, null);
            });
        }
      });
      if (u.hit && !u.hit.dead && a < 0.86) {
        const b = u.hit;
        c.globalAlpha *= clamp((0.86 - a) * 4);
        place(c, X(b) + 24, display(b).drawY - 24, -0.31, 0.58, () =>
          paw(c, false),
        );
      }
    }
    c.restore();
  };
}
