// Additional live props. Coordinates come from actors, zones and contact
// records, so a missed punch or missed catch never invents a target.
import {
  place,
  shape,
  oval,
  white,
  ink,
  lemon,
  clamp,
  flare,
  sides,
} from "./ink";
import { heart, paw, bell, storm } from "./role-flourish";
import { rainbow } from "./close-up";
import { omen } from "./myth";
import {
  line,
  arc,
  clock,
  umbrella,
  feather,
  screen,
  icicle,
  leaf,
  carrot,
  claw,
  tooth,
  bamboo,
  handset,
  rice,
  eye,
  message,
  mitten,
  bead,
  whale,
  fire,
  wave,
  moon,
  cloud,
  spark,
  shoot,
  drop,
  discharge,
  photo,
  wall,
  fish,
} from "./emblems";
const { sin, cos, PI, abs, atan2, hypot, max, min } = Math;
const sky = "#89f4ff",
  berry = "#fd7795",
  mint = "#6eebaf",
  gold = "#ffbc42";
const pulse = (t, at, w = 0.14) => clamp(1 - abs(t - at) / w);
const blend = (x, u, f) => x + (u - x) * f;
function coil(c, x, y, a, b, t, color, slack) {
  const points = [];
  for (let j = 0; j < 25; j++) {
    const f = j / 24;
    points.push(
      blend(x, a, f),
      blend(y, b, f) + sin(PI * f) * slack + 5 * sin(12 * PI * f + t * 12),
    );
  }
  line(c, points, ink, 10);
  line(c, points, color, 5);
}
export function routines(api) {
  const { c, display, X, Y, P, label } = api,
    tilt = sin(P);
  const head = (p) => display(p).drawY;
  function stamp(fn, x, y, size = 0.52, angle = 0, ...args) {
    place(c, x, y, angle, size, () => fn(c, ...args));
  }
  function beam(x, y, h, k, color, width = 10) {
    line(c, [x, y, h, k], ink, width + 5);
    line(c, [x, y, h, k], color, width);
  }
  function ripple(x, y, r, hue, start = 0, end = PI * 2) {
    arc(c, x, y, r, start, end, hue, 10, tilt);
    arc(c, x, y, r + 2, start, end, white, 3, tilt);
  }
  function play(p, t, world) {
    const u = p.ult,
      s = p.card.slot;
    if (!u || u.n < 18) return;
    const x = X(p),
      y = head(p),
      b = Y(p),
      age = t - u.at,
      q = clamp(age / (u.end - u.at));
    const h = u.hit && !u.hit.dead ? u.hit : null,
      hit = clamp((t - (u.hitAt ?? t)) * 3.5);
    const m = u.mate && !u.mate.dead ? u.mate : p,
      mx = X(m),
      my = head(m);
    const dir = u.dir,
      ang = atan2(sin(dir) * tilt, cos(dir));
    const dx = (l, r = 0) => x + l * cos(dir) - r * sin(dir);
    const dy = (l, r = 0) => b + (l * sin(dir) + r * cos(dir)) * tilt - 23;
    const hue = p.side ? "#fd5167" : "#00ccaf";
    const trail = (angle = dir, size = 1) => {
      for (let j = -1; j <= 1; j++) {
        const d = 54 + j * 8 + sin(age * 26 + j) * 7;
        const offsetX = x - 19 * j * sin(angle),
          offsetY = y + 19 * j * cos(angle);
        line(
          c,
          [
            offsetX - cos(angle) * d,
            offsetY - sin(angle) * d * tilt,
            offsetX - cos(angle) * d * 1.85,
            offsetY - sin(angle) * d * 1.85 * tilt,
          ],
          j ? white : gold,
          size * (j ? 4 : 8),
        );
      }
    };
    c.save();
    c.lineCap = c.lineJoin = "round";
    c.globalAlpha *= clamp(min(age, u.end - t) * 11);
    switch (s) {
      case 2:
        stamp(umbrella, dx(63), dy(63), 1.04, ang + 1.56, lemon);
        for (const j of sides)
          line(
            c,
            [dx(60, j * 31), dy(60, j * 31), dx(31, j * 93), dy(31, j * 93)],
            sky,
            6,
          );
        break;
      case 3:
        stamp(bell, x + 35, y - 34, 0.46, 0.27 * sin(age * 22), cos(age * 22));
        break;
      case 4:
        if (age < 0.88)
          stamp(
            bead,
            x - 31,
            y - 25 - 19 * abs(sin(11 * age)),
            0.94,
            age * 11,
            16,
            berry,
          );
        break;
      case 5: {
        const d = 58 + 102 * pulse(age, 0.42, 0.27);
        for (let j = 0; j < 7; j++) {
          const a = age * 5 + (2 * PI * j) / 7,
            l = a + (2 * PI) / 7;
          discharge(
            c,
            x + cos(a) * d,
            y + sin(a) * d * tilt,
            x + cos(l) * d,
            y + sin(l) * d * tilt,
            t,
          );
        }
        break;
      }
      case 6:
        stamp(leaf, x + 38, y + 7, 0.65, sin(age * 10));
        for (let j = 0; j < 5; j++) {
          const f = (2 * age + j / 5) % 1;
          stamp(
            drop,
            blend(x, mx, f),
            blend(y, Y(m), f) - sin(PI * f) * 76,
            0.36,
            0.2,
          );
        }
        break;
      case 7:
        if (u.mate && m !== p) {
          coil(c, x, y + 17, mx, my + 12, t, berry, 19);
          const f = (age * 2) % 1;
          flare(
            c,
            blend(x, mx, f),
            blend(y + 17, my + 12, f) + sin(PI * f) * 19,
            0.78,
            age,
          );
        }
        stamp(handset, x - 42, y - 17, 0.67, -1.11);
        break;
      case 9:
        stamp(rice, x + 45, y + 13 - 9 * abs(sin(26 * age)));
        stamp(clock, mx - 39, my - 35, 0.48, 0.15, age * 4);
        break;
      case 11:
        stamp(spark, x - 42, y - 20, 0.57, 0.17 * sin(34 * age));
        break;
      case 12:
        ripple(x, b, 45 + 52 * (1 - clamp((age - 0.42) * 2)), sky);
        break;
      case 13:
        if (h) {
          for (let j = 0; j < 3; j++)
            stamp(
              message,
              x + sin(j * 3 + hit * 8) * 33,
              y - 39 - (j + 1) * 31 * hit,
              0.5 - j * 0.08,
              sin(j) * 0.33,
            );
        } else if (q < 0.75)
          stamp(message, dx(61), dy(61), 0.52 + 0.13 * sin(14 * age));
        else stamp(fish, x, y - 54, 0.58, age * 6);
        break;
      case 14:
        if (!h) stamp(umbrella, dx(62), dy(62), 0.79, ang - 1.57, sky);
        else
          for (let j = 0; j < 3; j++)
            stamp(
              wave,
              dx(47 + j * 45 * hit),
              dy(47 + j * 45 * hit),
              0.74,
              0.22 * sin(12 * age + j),
            );
        break;
      case 15:
        for (const j of sides)
          stamp(
            bell,
            x + j * 47,
            y - 33,
            0.52,
            0.38 * j * cos(22 * age),
            sin(22 * age),
          );
        break;
      case 16:
        stamp(icicle, x + 37, y - 28, 0.57, age * 3);
        break;
      case 17:
        stamp(storm, x + 33, y - 53, 0.6, 0.15 * sin(17 * age), age);
        break;
      case 18:
        if (m.carry?.src === p)
          stamp(whale, mx, my + 34, 1.11, 0.09 * sin(10 * age));
        else stamp(cloud, mx, my + 31, 0.61);
        break;
      case 19: {
        const f = clamp(age / 0.28);
        stamp(
          photo,
          blend(x, mx, f) + 29,
          blend(y, my, f) + 17 - 51 * sin(f * PI),
          0.62,
          -0.08 + 0.51 * f,
        );
        flare(c, x - 39, y - 28, 1.4 * (1 - f), age);
        break;
      }
      case 20:
        stamp(
          umbrella,
          x,
          y - 53,
          0.88 + 0.22 * sin(PI * q),
          0.19 * sin(age * 9),
          berry,
        );
        break;
      case 25:
        if (age < 0.87) {
          const a = abs(sin(((age - 0.12) * PI) / 0.3));
          stamp(leaf, dx(37 + 21 * a), dy(37 + 21 * a), 0.63, ang + 0.61);
        }
        break;
      case 26:
        if (!u.count)
          stamp(mitten, x + 35, y - 19 + 8 * sin(34 * age), 0.46, ang);
        else {
          stamp(umbrella, dx(93), dy(93), 1.28, ang + 1.57, gold);
          ripple(
            x,
            b,
            163 * clamp((age - 0.38) * 5),
            lemon,
            dir - PI / 2,
            dir + PI / 2,
          );
        }
        break;
      case 27:
        if (age < 0.54)
          label(
            x + 31,
            y - 47,
            String(3 - Math.floor(age / 0.18)),
            36,
            lemon,
            ink,
          );
        else {
          for (let j = 0; j < 3; j++) {
            const r = clamp((age - 0.54 - j * 0.074) * 2.54) * 282;
            if (r > 0 && r < 282) ripple(x, b, r, gold, dir - 0.69, dir + 0.69);
          }
          stamp(carrot, x, y - 39 - 50 * sin((age - 0.54) * 4.5), 0.46, t * 10);
        }
        break;
      case 28:
        stamp(leaf, x + 21, y + 27, 1.11, 0.49);
        trail(dir, 0.72);
        break;
      case 29: {
        const stretch = 43 + pulse(age, 0.39, 0.25) * 92;
        discharge(c, x, y + 10, dx(stretch), dy(stretch), age);
        stamp(mitten, dx(stretch), dy(stretch), 0.83, ang + PI / 2);
        if (h) flare(c, X(h), head(h), 1.24 * (1 - hit), age);
        break;
      }
      case 33: {
        const a = u.angle ?? u.dir,
          l = 159 * clamp(age * 9);
        const px = x + l * cos(a),
          py = b + l * sin(a) * tilt;
        arc(c, x, b, l, a - 1.28, a, gold, 9, tilt);
        beam(x, b - 13, px, py, gold, 14);
        stamp(clock, px, py, 0.52, 0, age);
        break;
      }
      case 34:
        for (let j = 0; j < 4; j++)
          arc(
            c,
            x,
            y,
            53 + 12 * q,
            age * 19 + j * 1.57,
            age * 19 + j * 1.57 + 1.27,
            j % 2 ? white : berry,
            7,
            0.78,
          );
        if (u.leapt) trail(dir, 1.34);
        break;
      case 35:
        for (const j of sides) {
          const v = j > 0 ? u.right : u.left;
          discharge(
            c,
            x + 22 * j,
            y,
            v ? X(v) : dx(8, j * 92),
            v ? head(v) : dy(8, j * 92),
            age,
          );
        }
        break;
      case 36:
        for (const j of sides)
          stamp(
            paw,
            x + 37 * j,
            y + 21 + 11 * j * sin(17 * age),
            0.47,
            0.15,
            false,
          );
        break;
      case 37:
      case 43: {
        const gap =
          s === 37
            ? 178 - 163 * clamp((age - 0.34) / 0.42)
            : 145 - 130 * clamp((age - 0.12) / 0.25);
        for (const j of sides) {
          const off = j * gap;
          const end = s === 37 ? 180 : 131;
          const l = end * 0.5;
          beam(
            dx(9, off),
            dy(9, off),
            dx(end, off),
            dy(end, off),
            s === 37 ? sky : berry,
            13,
          );
          stamp(
            screen,
            dx(l, off),
            dy(l, off),
            0.82,
            ang + PI * 0.5,
            s === 37 ? "#515aca" : "#ff80ad",
          );
        }
        break;
      }
      case 38: {
        const l = 29 + 99 * pulse(age, 0.32, 0.23);
        stamp(umbrella, dx(l), dy(l), 0.94, ang + PI * 0.5);
        if (h) flare(c, X(h), head(h), 1.51 * (1 - hit), age);
        break;
      }
      case 41:
        for (const j of sides)
          stamp(
            claw,
            x + j * (40 + hit * 25),
            y + 8,
            0.61 + 0.14 * sin(27 * t),
            j * 0.27,
          );
        if (h && hit < 1) discharge(c, x, y, X(h), head(h), age);
        else stamp(spark, x, y - 56, 0.61, 0.07 * sin(17 * age));
        break;
      case 42: {
        const a = u.aim;
        rainbow(c, mx, my + 12, X(a), Y(a) - 18, 128 - 74 * q);
        stamp(cloud, mx, my + 21, 0.54);
        stamp(cloud, X(a), Y(a) - 12, 0.54);
        break;
      }
      case 44:
        stamp(umbrella, mx, my - 58, 1.01, 0.18 * sin(age * 15), sky);
        for (const j of sides)
          line(c, [mx + j * 18, my - 27, mx + j * 32, my - 44], white, 4);
        break;
      case 45:
        if (age < 0.38) ripple(X(u.aim), Y(u.aim), 82, hue);
        else if (u.count > 1)
          label(x + 32, y - 42, "×" + u.count, 28, lemon, ink);
        break;
      case 46:
        for (const j of sides)
          stamp(
            bead,
            x + j * (33 + 18 * sin(age * 17)),
            y - 31,
            0.93,
            age * 8,
            18,
            "#cb9462",
          );
        break;
      case 48: {
        const f = clamp(age * 1.8);
        stamp(moon, x - 48, y - 34, 0.62);
        flare(
          c,
          blend(x, mx, f) + 29,
          blend(y, my, f) - 44 - sin(f * PI) * 71,
          1.32,
          age,
        );
        break;
      }
      case 49:
        for (const side of sides) {
          const pts = [];
          for (let j = 0; j < 16; j++) {
            const a = (j * PI) / 15,
              d = 62 + 91 * sin(a);
            const dist = 21 + (174 * j) / 15,
              sweep = side * (d - 42 * q);
            pts.push(dx(dist, sweep), dy(dist, sweep));
          }
          line(c, pts, ink, 18);
          line(c, pts, berry, 13);
          for (let j = 1; j < 16; j += 2)
            oval(c, pts[j * 2], pts[j * 2 + 1], 4, 4, lemon, null);
        }
        break;
      case 50:
        for (let j = 1; j <= 3; j++)
          stamp(
            drop,
            x + sin(j * 12 + 9 * t) * 21,
            y - 33 - 65 * ((age + j / 3) % 1),
            0.38,
            0.1,
          );
        stamp(feather, x + 41, y - 57, 0.49, 0.3 * sin(age * 16));
        break;
      case 51:
        if (u.aim) {
          stamp(tooth, X(u.aim), Y(u.aim) - 25, 0.74, ang - 1.52);
          stamp(bamboo, x + 32, y + 15, 0.87, ang + 1.6);
        }
        break;
      case 52:
        if (age < 0.56)
          beam(
            x,
            y + 6,
            X(u.origin) + 114 * cos(dir),
            Y(u.origin) + 114 * sin(dir) * tilt,
            "#99d55d",
            14,
          );
        else
          for (const j of sides)
            stamp(
              paw,
              dx(-86, j * 22),
              dy(-86, j * 22),
              0.65,
              ang - PI * 0.5,
              false,
            );
        break;
      case 53:
        if (!u.leapt) line(c, [x, y - 18, x - 5, y - 85], gold, 15);
        else trail(dir, 1.1);
        break;
      case 54: {
        const shut = h && h.gripped === p;
        const l = shut ? X(h) : dx(69),
          v = shut ? head(h) : dy(69);
        for (const j of sides)
          stamp(tooth, l, v + j * (shut ? 18 : 44), 0.61, j === 1 ? 0 : PI);
        break;
      }
      case 55: {
        const r = 143 - u.count * 23;
        beam(dx(75, -144), dy(75, -144), dx(75, r), dy(75, r), "#fa752e", 27);
        stamp(leaf, dx(75, -139), dy(75, -139), 0.77, ang);
        break;
      }
      case 56:
        stamp(cloud, x, y - 53, 0.64, 0.16 * sin(7 * t), "#63537e");
        for (let i = 0; i < 3; i++)
          flare(c, x - 42 + i * 43, y - 61 + cos(i * 3 + t * 13) * 11, 0.53, i);
        break;
      case 59: {
        const v = u.target,
          a = u.second;
        if (v && a && !v.dead && !a.dead) {
          const length = hypot(a.x - v.x, a.y - v.y);
          coil(
            c,
            X(v),
            head(v) + 8,
            X(a),
            head(a) + 8,
            t,
            length > u.rest ? lemon : berry,
            max(0, u.rest - length) * 0.7,
          );
          for (const k of [v, a])
            stamp(bead, X(k), head(k) + 17, 0.77, age * 7, 17, berry);
        } else stamp(bead, x + 49, y - 12, 0.97, age * 8, 19, berry);
        break;
      }
      case 61:
        stamp(cloud, X(u.aim), Y(u.aim) - 158, 0.82);
        for (const j of sides)
          beam(x + j * 18, y - 21, X(u.aim) + j * 13, Y(u.aim) - 152, berry, 7);
        break;
      case 62:
        if (age <= 0.34)
          stamp(bamboo, x - 24, y - 39, 0.58, ang + PI * 0.5, "7");
        else trail(dir, 0.73);
        break;
      case 64:
        if (u.hiccup) label(x + 49, y - 30, "嗝", 29, white, ink);
        else
          for (let j = 0; j < 2; j++) {
            const f = clamp((age - 0.15 - 0.74 * j) * 1.58);
            if (f <= 0 || f >= 1) continue;
            ripple(x, b, 196 * f, mint);
            for (let i = 0; i < 5; i++) {
              const a = i * PI * 0.4;
              stamp(
                heart,
                x + 196 * f * cos(a),
                b + 196 * f * sin(a) * tilt,
                0.51,
              );
            }
          }
        break;
      case 65:
        if (age < 0.54) {
          stamp(wall, X(u.aim), Y(u.aim) - 14, 0.73);
          trail(atan2(p.vy, p.vx));
        } else
          for (const j of sides) stamp(wall, x + j * 48, b - 27, 0.66, 0.04);
        break;
      case 66:
        stamp(moon, x + 42, y - 37, 0.69, age * 2.8);
        if (u.first && u.count)
          for (const j of sides)
            stamp(wave, dx(0, 142 * j), dy(0, 142 * j), 0.73, 0.21 * j);
        break;
      case 67:
        stamp(shoot, x + 42, y - 17 - 11 * sin(age * 11), 0.54, 0.31);
        break;
      case 68:
        for (const j of sides) {
          const f = h ? pulse(t - u.hitAt, j < 0 ? 0.06 : 0.23) : 0;
          stamp(
            paw,
            blend(x + 42 * j, h ? X(h) : x, f),
            blend(y, h ? head(h) : y, f),
            0.67,
            j * 0.3,
          );
          if (h && u.count) stamp(eye, X(h) + j * 14, head(h), 0.49, j * 0.16);
        }
        break;
      case 69:
        if (!u.braked) trail();
        else
          for (const j of sides) stamp(paw, x + 50 * j, b - 6, 0.52, 0.31 * j);
        break;
      case 70:
        for (const j of sides)
          beam(x + j * 44, y - 21, x - j * 44, y + 27, "#4b3866", 13);
        if (h && hit < 1) arc(c, x, y, 83, -PI, -PI + PI * hit, lemon, 9);
        break;
      case 71:
        ripple(x, b, (u.radius || 153) * clamp(age * 1.74), berry);
        stamp(message, x + 48, y - 47, 0.72, 0.11);
        label(x + 48, y - 50, "喵", 21, white, ink, 5);
        break;
      case 72:
        for (const j of sides)
          stamp(claw, dx(68, 69 * j), dy(68, 69 * j), 0.88, ang + PI * 0.5);
        if (u.aim) {
          if (u.count === 3) stamp(wall, X(u.aim), Y(u.aim) - 16, 0.94, PI);
          else flare(c, X(u.aim), Y(u.aim) - 27, 1.15, t);
        }
        break;
      case 73:
        if (age >= 0.52)
          for (const j of sides)
            stamp(
              paw,
              x + j * 22,
              y - 17 + 15 * sin(age * 21 + j),
              0.44,
              j * 0.27,
              false,
            );
        break;
      case 74:
        if (m.carry?.src === p) {
          stamp(cloud, mx, my + 32, 0.98);
          for (const j of sides)
            stamp(claw, mx + j * 36, my + 43, 0.34, 0.19 * j);
        } else stamp(heart, x - 38, y - 31, 0.45);
        break;
      case 76:
        for (const j of sides)
          stamp(
            carrot,
            x + j * 40,
            y - 21 + 19 * sin(14 * t + j),
            0.71,
            -j * 0.26,
          );
        break;
      case 77:
        if (t < u.trigger) stamp(fire, x, y - 70, 0.56 + q);
        break;
      case 78:
      case 79:
      case 80:
        omen(api, p, u, t, world);
        break;
    }
    c.restore();
  }
  return play;
}
