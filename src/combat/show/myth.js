import {
  place,
  oval,
  white,
  lemon,
  ink,
  shape,
  clamp,
  pop,
  mirror,
  flare,
} from "./ink";
import { arc, line, fire, clock, feather, wave, bead, drop } from "./emblems";
const { PI, sin, cos, max, min, atan2, hypot } = Math;
const full = PI * 2,
  gold = "#ffbd31",
  red = "#ee3831",
  foam = "#92fff7",
  cyan = "#2392ee";
function corona(c, t, r, bg) {
  for (let j = 0; j < 24; j++) {
    const a = (j * PI) / 12 + 0.4 * t;
    place(c, 0, 0, a, (r * (1 + 0.05 * sin(j + t * 12))) / 110, () => {
      shape(
        c,
        j % 3 ? "M-4 -100 L1 -141 L4 -106Z" : "M-10 -95 L0 -157 L11 -96Z",
        j % 3 ? lemon : gold,
        null,
      );
    });
  }
  oval(c, 0, 0, r, r, bg, gold, 9);
  arc(c, 0, 0, r + 7, 0, full, white, 4);
}
function starField(c, t, hue) {
  const g = c.createRadialGradient(0, 0, 42, 0, 0, 215);
  g.addColorStop(0, hue);
  g.addColorStop(1, "#1b1543");
  c.fillStyle = g;
  c.fillRect(-400, -238, 800, 476);
  for (let i = 1; i < 45; i++) {
    const x = 197 * cos(i * 5.58),
      y = 111 * sin(47 * i);
    flare(c, x, y, 0.24 + 0.14 * sin(i * 13 + t * 6), i + t);
  }
}
export function myth(c, n, t, front, stamp) {
  const power = pop((t - 0.29) * 2.5);
  if (!front)
    starField(c, t, ["#ff5526", "#159a9c", "#7657d5", "#da4920"][n - 77]);
  switch (n) {
    case 77:
      if (!front) {
        place(c, 12, -33, 0, 0.88 + 0.15 * power, () =>
          corona(c, t, 104, "#ff6e30"),
        );
        mirror(c, () => {
          shape(
            c,
            "M81 103 L114 -33 L128 7 L151 -68 L193 32 L214 -28 L249 130Z",
            "#722135",
            "#ff8f37",
            6,
          );
          shape(
            c,
            "M99 92 L128 31 L147 49 L155 -23 L185 45 L156 11 L149 73 L133 54Z",
            lemon,
            null,
          );
        });
      } else
        mirror(c, (side) => {
          for (let j = 0; j < 4; j++) {
            const f = (t * 1.27 + j / 4) % 1;
            stamp(
              fire,
              119 + j * 23,
              87 - 133 * f,
              1.13 - f * 0.61,
              0.16 * sin(t * 14 + j),
            );
            flare(
              c,
              111 + j * 26 + 13 * cos(j),
              84 - f * 211,
              0.74 - 0.36 * f,
              t * side,
            );
          }
        });
      break;
    case 78:
      if (!front) {
        mirror(c, () => {
          for (let j = 0; j < 4; j++) {
            const a = PI * 0.5 * power + j * 0.28;
            arc(
              c,
              14,
              0,
              95 + j * 23,
              -2.32 + a,
              0.4 + a,
              j % 2 ? foam : cyan,
              8,
              0.83,
            );
            stamp(
              bead,
              17 + (95 + j * 23) * cos(0.4 + a),
              0.83 * (95 + j * 23) * sin(0.4 + a),
              1,
              0,
              9 + j * 1.8,
            );
          }
          stamp(wave, 127, -2 - 31 * power, 1.65, -0.38);
        });
      } else
        mirror(c, (side) => {
          stamp(
            wave,
            121 + 23 * power,
            68 - 31 * power,
            1.13 + 0.48 * power,
            0.14,
          );
          for (let j = 0; j < 4; j++) {
            const f = (t * 1.45 + 0.27 * j) % 1;
            stamp(
              drop,
              79 + j * 31,
              56 - 115 * f,
              0.53 - 0.26 * f,
              0.44 * sin(j + side * f),
            );
          }
        });
      break;
    case 79:
      if (!front) {
        oval(c, 0, 0, 135, 135, "#372072", lemon, 3);
        for (let i = 0; i < 60; i++)
          place(c, 0, 0, (i * PI) / 30, 1, () =>
            line(
              c,
              [0, -127, 0, i % 5 ? -118 : -106],
              i % 5 ? gold : white,
              i % 5 ? 2 : 6,
            ),
          );
        for (let i = 0; i < 3; i++)
          place(c, 0, 0, -2.23 + i * 0.6 + t * (i % 2 ? -1 : 1) * 6, 1, () =>
            shape(
              c,
              "M-5 0 L-5 -100 L-12 -100 L0 -138 L13 -100 L5 -100 L5 0Z",
              gold,
              white,
              2,
            ),
          );
        mirror(c, () => stamp(clock, 149, -33, 1, -0.18, -t * 2, "#ac8afe"));
      } else
        mirror(c, (s) => {
          for (let j = 0; j < 3; j++) {
            const f = (t + j / 3) % 1;
            stamp(
              feather,
              91 + 86 * f,
              74 - 130 * f + 0.17 * s,
              0.45 + 0.6 * f,
              0.74 * f,
            );
            flare(c, 85 + 66 * f, 63 - 127 * f, 0.54, j);
          }
        });
      break;
    case 80:
      if (!front) {
        corona(c, -t, 114 + 7 * power, "#120d2e");
        for (let i = 0; i < 4; i++)
          arc(
            c,
            0,
            0,
            145 + i * 15,
            0.77 + i + t,
            3.73 + i + t,
            i % 2 ? white : gold,
            3,
            0.83,
          );
      } else {
        for (const j of [-1, 1]) {
          const a = t * 1.67 + PI * 0.5 * j,
            b = a + 1.14;
          arc(c, 0, 0, 151, a, b, gold, 9, 0.54);
          arc(c, 0, 0, 155, a, b, white, 3, 0.54);
          flare(c, 155 * cos(b), 84 * sin(b), 1.63, t);
        }
      }
      break;
  }
}

// Warnings are drawn in ground coordinates. A locked line never follows a live
// target; an annulus always follows the exact gap and radius used by physics.
export function omen(api, p, u, t, world) {
  const { c, X, Y, P, options } = api;
  const { dir, origin: o, slot, trigger } = u;
  const a = t - u.at,
    span = trigger - u.at;
  const q = clamp(a / span),
    after = t - trigger,
    tilt = sin(P);
  const warm = after < 0;
  const mark = p.side ? "#e54338" : "#048f91";
  const x = X(o),
    y = Y(o);
  const wavelets = options.reduced ? 2 : 5;
  if (slot === 78) {
    const from = X(p),
      base = Y(p);
    c.save();
    const center = { x: 0, y: 0 };
    c.beginPath();
    c.ellipse(
      X(center),
      Y(center),
      world.r,
      world.r * world.aspect * tilt,
      0,
      0,
      full,
    );
    c.clip();
    c.save();
    c.translate(from, base);
    c.scale(1, tilt);
    c.rotate(dir);
    if (warm) {
      c.beginPath();
      c.arc(0, 0, u.range, -u.arc, u.arc);
      c.arc(0, 0, 89, u.arc, -u.arc, true);
      c.closePath();
      c.fillStyle = "#168df03a";
      c.fill();
      c.strokeStyle = mark;
      c.lineWidth = 5;
      c.stroke();
    }
    const sweep = u.range * (warm ? 1 - q : clamp(after * 2.2));
    const w = u.width;
    c.fillStyle = warm ? "#85fafa22" : "#3cc7ee39";
    c.fillRect(0, -w, u.range, 2 * w);
    for (const side of [-1, 1]) {
      line(c, [0, side * w, u.range, side * w], foam, 3);
      for (let j = 0; j < 3; j++)
        place(
          c,
          (((j + 3.37 + (warm ? -1 : 1) * a * 1.68) % 3) / 3) * u.range,
          side * w * 0.44,
          0,
          0.98,
          () => {
            if (warm) c.scale(-1, 1);
            shape(c, "M-13 -14 L7 0 L-13 14", null, cyan, 13);
            shape(c, "M-13 -14 L7 0 L-13 14", null, white, 6);
          },
        );
    }
    c.restore();
    for (let j = 0; j < wavelets; j++) {
      const d =
        (j / (wavelets - 1) - 0.5) * 2 * (warm ? sweep * sin(u.arc) : w);
      if (sweep > 45)
        place(
          c,
          from + sweep * cos(dir) - d * sin(dir),
          base + (sweep * sin(dir) + d * cos(dir)) * tilt - 11,
          0.11 * sin(10 * t + j),
          warm ? 0.49 : 0.84,
          () => {
            if (cos(dir) < 0) c.scale(-1, 1);
            wave(c);
          },
        );
    }
    c.restore();
  }
  if (slot === 79) {
    const dx = u.aim.x - o.x,
      dy = u.aim.y - o.y;
    const run = hypot(dx, dy);
    c.save();
    c.translate(x, y);
    c.scale(1, tilt);
    c.rotate(atan2(dy, dx));
    c.fillStyle = warm ? "#5f2a964b" : "#ffd94548";
    c.fillRect(0, -u.width, run, u.width * 2);
    for (const side of [-1, 1]) {
      line(c, [0, u.width * side, run, u.width * side], mark, 9);
      line(c, [0, u.width * side, run, u.width * side], lemon, 4);
    }
    line(c, [0, 0, run, 0], gold, 3);
    c.restore();
    for (let j = 0; j < wavelets; j++) {
      const f = warm ? (j + 0.5) / wavelets : clamp(after * 3.8 - j * 0.066);
      place(
        c,
        x + f * dx,
        y + f * dy * tilt - 11,
        atan2(dy * tilt, dx) + 0.88,
        warm ? 0.36 : 0.75,
        () => feather(c),
      );
    }
    if (warm) place(c, x, y - 38, -0.12, 0.82, () => clock(c, q));
  }
  if (slot === 80) {
    const r = max(1, u.radius),
      lo = dir + u.arc,
      hi = dir + full - u.arc;
    if (r < 56) {
      // A recruited lion winds up without doing the wild pull. Preview the
      // direction of its safe passage while the physical radius is still zero.
      arc(c, x, y, 71, lo, hi, gold, 5, tilt);
      flare(c, x + 71 * cos(dir), y + 71 * tilt * sin(dir), 1.3, t);
      return;
    }
    arc(c, x, y, r, lo, hi, mark, 25, tilt);
    arc(c, x, y, r, lo, hi, gold, 17, tilt);
    arc(c, x, y, r, lo, hi, white, 6, tilt);
    for (let j = 1; j <= 12; j++) {
      const h = lo + ((hi - lo) * j) / 13;
      const v = p.boss && warm ? -1 : 1;
      place(
        c,
        x + r * cos(h),
        y + r * tilt * sin(h),
        atan2(tilt * sin(h), cos(h)),
        v * 0.87,
        () => shape(c, "M-5 -8 L16 0 L-5 8Z", lemon, ink, 2),
      );
    }
    for (const h of [lo, hi])
      flare(c, x + r * cos(h), y + r * tilt * sin(h), 1.32, t);
    const gap = max(63, r);
    const xx = x + gap * cos(dir),
      yy = y + gap * tilt * sin(dir);
    oval(c, xx, yy, 19, 19, "#206b6c", foam, 4);
    flare(c, xx, yy, 0.85, 0.07 * t);
  }
}
export function eruption(c, x, y, phase, r, kind) {
  const punch = 1 - phase;
  if (kind === 77) {
    for (let j = -2; j <= 2; j++) {
      const f = sin(PI * phase),
        dx = j * r * 0.31;
      const height = (j % 2 ? 79 : 121) * f;
      line(c, [x + dx * 0.6, y, x + dx, y - height], red, punch * 27 + 1);
      line(c, [x + dx * 0.6, y, x + dx, y - height], lemon, punch * 9 + 1);
      place(c, x + dx, y - height, j * 0.18, 0.48 + punch * 0.56, () =>
        fire(c),
      );
    }
  } else if (kind === 17) {
    const u = x + 21 * sin(phase * PI * 5);
    const coords = [
      x - 8,
      y - 157,
      u,
      y - 109,
      x - 27,
      y - 96,
      x + 15,
      y - 88,
      x,
      y,
    ];
    line(c, coords, "#694abe", 3 + 17 * punch);
    line(c, coords, lemon, 2 + 10 * punch);
    line(c, coords, white, 4 * punch);
  } else if (kind === 67) {
    place(c, x, y - 23, 0, sin(phase * PI) * 1.52, () => {
      shape(c, "M-15 10 Q-4 -22 2 -41 Q23 -13 17 10Z", "#9df348", ink);
      shape(c, "M-12 14 L16 -16 L15 16Z", lemon);
    });
  }
}
