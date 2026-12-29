// Screen-space accents anchored to the rendered poses and actual contacts.
// Nothing here samples the simulation RNG, changes links or spawns hits.
import { roleFx } from "./role-fx";
const { PI, sin, cos, min, max, abs, hypot, atan2, sqrt, floor } = Math,
  TAU = PI * 2;
const clamp = (n) => min(1, max(0, n));
const mix = (a, b, u) => a + (b - a) * u;
export function createToons({
  c,
  X,
  Y,
  P,
  display,
  ellipse: oval,
  path,
  star,
  label,
  options,
}) {
  const tilt = sin(P),
    sparse = options.reduced;
  const roleMarks = roleFx({ c, X, Y, P, display, options, label });
  function swirl(x, y, rx, ry, start, angle, color, width, rotation = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, rotation, start, start + angle);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function bulb(x, y, rx, ry, fill, stroke, w = 2) {
    oval(x, y, rx, ry, fill, stroke, w);
    oval(x - rx * 0.24, y - ry * 0.44, rx * 0.35, ry * 0.21, "#ffffffcf");
  }
  function flake(x, y, r, col) {
    oval(x, y, r, r * 0.82, col, "#844560", 2);
    for (const k of [-1, 0, 1])
      oval(x + k * r * 0.68, y + 0.52 * r, r * 0.48, r * 0.35, col);
    oval(x - 0.15 * r, y - 0.43 * r, r * 0.4, r * 0.16, "#fff");
  }
  function thunder(x0, y0, x1, y1, size, age, col = "#7325bf") {
    const dx = x1 - x0,
      dy = y1 - y0,
      k = hypot(dx, dy) || 1;
    const points = [x0, y0];
    for (let j = 1; j < 4; j++) {
      const n =
        (j % 2 ? 1 : -1) * size * (0.8 + sin(j * 39 + floor(age * 22)) * 0.4);
      points.push(
        x0 + (dx * j) / 4 - (dy / k) * n,
        y0 + (dy * j) / 4 + (dx / k) * n,
      );
    }
    points.push(x1, y1);
    path(points, null, col, size * 0.9);
    path(points, null, "#ffe84e", size * 0.46);
    path(points, null, "#fff9cb", size * 0.16);
  }
  function trail(p, pose, t, x, y, k) {
    // Reuse a tiny circular sample buffer, so a ricochet leaves a visible kink.
    const points = (pose.trail ??= Array.from({ length: 9 }, () => ({
      x,
      y,
      t: -5,
    })));
    let j = pose.j ?? 0;
    if (t - points[j].t > 0.024) {
      j = pose.j = (j + 1) % points.length;
      points[j].x = x;
      points[j].y = y;
      points[j].t = t;
    }
    const fast = k === 4 || k === 5 || k === 7 || (k === 17 && p.ult.leapt);
    if (pose.speed < 238 && !fast) return;
    const hue =
      k === 4
        ? "#167edb"
        : k === 5 || k === 7
          ? "#8430c9"
          : k === 17
            ? "#ff8b35"
            : "#478fb9";
    const cell = (i) => points[(j + points.length - i) % points.length];
    const end = cell(sparse ? 3 : 7);
    if (t - end.t > 0.42 || hypot(end.x - x, end.y - y) < 45) return;
    let prev = cell(0);
    const pen = c.globalAlpha;
    for (let i = 1; i < (sparse ? 4 : 9); i++) {
      const v = cell(i),
        d = min(1, max(0.07, 1 - (t - v.t) * 3.5));
      if (t - v.t > 0.42) break;
      if (hypot(x - v.x, y - v.y) > 35) {
        c.globalAlpha = pen * d * 0.66;
        path([prev.x, prev.y, v.x, v.y], null, hue, (fast ? 30 : 11) * d);
        path([prev.x, prev.y, v.x, v.y], null, "#fff", (fast ? 16 : 6) * d);
      }
      prev = v;
    }
    c.globalAlpha = pen;
  }
  function orbit(x, y, r, t, n, a, color) {
    for (let i = 0; i < n; i++) {
      const f = (i / n) * TAU + t;
      star(x + r * cos(f), y + r * a * sin(f), 5 + (i % 3) * 2, color);
    }
  }
  function ribbon(p, pose, t, qte) {
    const x = X(p),
      y = pose.drawY,
      k = p.ult?.n;
    const age = p.ult ? t - p.ult.at : 0;
    const base = Y(p);
    c.save();
    trail(p, pose, t, x, y, k);
    if (p.winding) {
      // Winding creatures remain in play; the red orbit tells you who is firing.
      const hue = p.side ? "#ff4d57" : "#ffd44d";
      for (let i = 0; i < 3; i++) {
        const a = t * 5 + (i * TAU) / 3;
        swirl(x, base, 59, 32, a, 1.13, "#fff", 10);
        swirl(x, base, 59, 32, a, 1.13, hue, 6);
        const d = (t * 3 + i / 3) % 1;
        star(x + 45 * cos(a), base - 99 * d, 14 * sin(d * PI), hue);
      }
      if (p.side) label(x, max(60, y - 60), "!", 36, "#fff177", "#d83755", 8);
      if (p === qte?.p && qte.kind === "mash" && !sparse) {
        const d = clamp((qte.ms - qte.last) / 235),
          side = qte.n % 2 ? 1 : -1;
        if (d < 1 && p.card.n === 6) {
          flake(
            x + side * 85 * (1 - d),
            y + 20 * d - 60 * sin(PI * d),
            23 - 12 * d,
            ["#ffb47d", "#ef97a9", "#cfadff"][qte.n % 3],
          );
        } else if (p.card.n === 4) {
          for (let i = 0; i < 5; i++) {
            const k = (qte.ms / 420 + i / 5) % 1,
              sign = i % 2 ? 1 : -1;
            bulb(
              x + sign * (34 + 41 * k),
              base - 18 - 37 * sin(PI * k),
              5 + 6 * sin(k * PI),
              5 + 7 * sin(k * PI),
              "#d8f9ff",
              "#3684c5",
            );
          }
        } else if (p.card.n === 0) {
          for (let i = 0; i < 3; i++) {
            const a = (i * TAU) / 3 + qte.ms * 0.006;
            swirl(x, y, 71, 42, a, 1.22, "#b467ec", 8);
            swirl(x, y, 71, 42, a, 1.22, "#ffe8fd", 4);
          }
        }
      }
    }
    if (p.sticky && p.z < 6) {
      for (let j = -1; j <= 1; j++) {
        const a = t * 11 + j * 14;
        const u = x + j * p.rad * 0.73 + sin(a) * 5,
          v = base + 7 * cos(a);
        const dx = sin(a) * 4,
          h = 9 + abs(sin(a)) * min(38, pose.speed * 0.3);
        path([u, v, u + dx, v - h], null, "#bc316f", 9);
        path([u, v, u + dx, v - h], null, "#ff94be", 6);
        bulb(u, v, 9, 5, "#ff87b8", "#cf3877");
      }
    }
    if (!p.ult) {
      c.restore();
      return;
    }
    const rise = clamp(age * 8),
      fade = clamp((p.ult.end - t) * 7),
      r = p.rad;
    c.globalAlpha *= min(rise, fade);
    // The same creature may take flight for both teams at once. Attach two
    // team-coloured ribbons under the model to complement the landing mark.
    if (p.z > 54 && (k === 2 || k === 10)) {
      const tint = p.side ? "#f3414b" : "#00b7a6";
      for (const j of [-1, 1]) {
        const angle = 0.18 + (j > 0 ? 0 : PI);
        swirl(x, y + 37, 39, 11, angle, 2.76, "#fff", 8);
        swirl(x, y + 37, 39, 11, angle, 2.76, tint, 5);
      }
    }
    if (k === 0) {
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + age * 13;
        const u = x + 104 * cos(a),
          v = y + 55 * sin(a);
        flake(u, v, 11 + (i % 2) * 3, i % 2 ? "#faa0e4" : "#cc8bf5");
        swirl(x, y, 103, 56, a - 0.78, 0.55, "#ffffffcb", 6);
      }
    } else if (k === 1) {
      for (let j = 0; j < (sparse ? 5 : 11); j++) {
        const d = (age * 2.2 + j * 0.29) % 1,
          a = j * 9.3 + floor(age * 2.2 + j * 0.29);
        const l = 40 + d * 86,
          u = x + cos(a) * l,
          v = y + sin(a) * l * 0.59 + d * 28 - 52 * sin(PI * d);
        const size = 4 + 6 * sin(d * PI);
        if (j % 3) bulb(u, v, size, size * 0.96, "#ff87ae", "#b32e71");
        else star(u, v, size * 1.35, "#fff9e8");
      }
    } else if (k === 2) {
      for (const j of [-1, 1]) {
        const dy = 15 * sin(6 * age + j);
        swirl(x + j * 64, y + dy, 19, 9, 0, 5.1, "#c7f7ff", 4, j * 0.32);
        star(x + j * 52, y - 58 + dy * 0.75, 8, "#fff");
      }
      for (let i = 0; i < 4; i++) {
        const q = (age * 1.75 + i * 0.25) % 1;
        const dx = sin(i * 13 + t) * 23 + (i % 2 ? 36 : -36);
        oval(
          x + dx,
          mix(y + 17, base, q),
          3 + 2 * sin(q * PI),
          6,
          "#79e0f8",
          "#3485ab",
          2,
        );
      }
    } else if (k === 3 && !p.targets?.length) {
      for (const h of [-1, 1])
        swirl(x, y + 8, 60, 38, h > 0 ? -0.68 : 2.46, 1.36, "#fff9f1", 4);
    } else if (k === 4) {
      const a = atan2(p.vy * tilt, p.vx);
      c.save();
      c.translate(x, y);
      c.rotate(a);
      for (let j = 0; j < (sparse ? 5 : 12); j++) {
        const sign = j % 2 ? -1 : 1,
          q = (age * 2.8 + j * 0.327) % 1;
        const u = -28 - 106 * q,
          v = sign * (22 + 32 * q + 8 * sin(8 * j)) + (1 - q) * 15;
        const l = 4 + 10 * sin(PI * q);
        bulb(u, v, l, l * 0.87, j % 3 ? "#cef6ff" : "#fff", "#56ace2");
      }
      for (const d of [-1, 1])
        path([-50, d * 39, -110, d * 44, -83, d * 51], null, "#fff", 4);
      c.restore();
    } else if (k === 5) {
      const a = atan2(p.vy * tilt, p.vx);
      c.save();
      c.translate(x, y);
      c.rotate(a);
      for (const j of [-1, 1]) {
        thunder(-37, j * 29, -135, j * 37, 12, age + j);
        star(-77, j * 45, 8, "#fff");
      }
      c.restore();
    } else if (k === 6) {
      // Scoops fly towards the mouth, short enough to leave the giant body clear.
      if (age < 1.35) {
        for (let i = 0; i < 3; i++) {
          const d = (age * 1.73 + i / 3) % 1,
            a = i * 2.46 + age;
          const u = x + cos(a) * (1 - d) * 148,
            v = y - 70 * sin(PI * d) + (1 - d) * sin(a) * 88;
          flake(u, v, 17 * (1 - d) + 5, ["#ffd07d", "#ef97a9", "#e3c5fc"][i]);
        }
      }
      orbit(x, y - 7, r * 1.24, age * 2.2, 5, 0.88, "#fff4a3");
      for (let j = 0; j < 2; j++)
        swirl(
          x,
          base,
          1.35 * r,
          0.81 * r,
          age * 2 + j * PI,
          0.95,
          "#fff7c7",
          6,
        );
    } else if (k === 7) {
      const rim = 66 + 4 * sin(t * 27);
      for (let i = 0; i < 5; i++) {
        const a = (TAU * i) / 5 + t * 4,
          b = a + 0.96;
        thunder(
          x + cos(a) * rim,
          y + sin(a) * rim,
          x + cos(b) * rim,
          y + sin(b) * rim,
          11,
          age + i,
        );
        if (i % 2 === 1) star(x + cos(a) * rim, y + sin(a) * rim, 11, "#fff");
      }
    } else if (k === 8) {
      for (let i = 0; i < 3; i++) {
        const d = (age * 2.8 + i / 3) % 1;
        for (const s of [-1, 1]) {
          const r = 50 + d * 34;
          swirl(
            x,
            y,
            r,
            r,
            s > 0 ? -0.53 : PI - 0.53,
            1.06,
            "#076661",
            8 - 4 * d,
          );
          swirl(
            x,
            y,
            r,
            r,
            s > 0 ? -0.53 : PI - 0.53,
            1.06,
            "#bcffdc",
            4 - 2 * d,
          );
        }
      }
    } else if (k === 9) {
      const b = 10 + 6 * sin(t * 7);
      bulb(x + 25, y + 1, b, b * 0.93, "#8ae9ffd4", "#3578aa");
      for (let i = 0; i < 3; i++) {
        const d = (age * 0.78 + i / 3) % 1;
        label(
          x + 38 + 22 * d,
          y - 11 - 82 * d,
          "Z",
          22 + 13 * d,
          "#fff6b5",
          "#623784",
          5,
        );
      }
    } else if (k === 10) {
      const centre = p.ult.aim || p;
      const ux = X(centre),
        uy = Y(centre);
      for (let j = 0; j < 4; j++) {
        const a = (j * PI) / 2 + age * 4;
        path(
          [
            ux + 98 * cos(a),
            uy + 69 * sin(a),
            ux + 78 * cos(a),
            uy + 54 * sin(a),
          ],
          null,
          "#fffef3",
          5,
        );
      }
      for (let i = 0; i < (sparse ? 3 : 7); i++) {
        const f = (age * 1.7 + i * 0.31) % 1;
        const tx = x + (i % 2 ? -1 : 1) * (32 + 38 * f);
        const ty = y + 34 + f * 68;
        const size = 8 + 11 * sin(PI * f);
        if (p.z > 60) bulb(tx, ty, size, size * 0.63, "#ecfaff", "#7bcff5");
      }
    } else if (k === 11) {
      for (const j of [-1, 1]) {
        const a = sin(t * 14 + j) * 0.2;
        path(
          [x + j * 37, y - 41, x + j * 68, y - 74 + a * 14, x + j * 54, y - 42],
          null,
          "#fffcde",
          7,
        );
      }
    }
    c.restore();
  }

  function tether({ n, a, b, at, end }, t) {
    if (a.dead || b.dead) return;
    const x = X(a),
      y = display(a).drawY + (n === 8 ? 8 : 21),
      u = X(b),
      v = display(b).drawY + 18;
    const angle = atan2(v - y, u - x),
      length = hypot(u - x, v - y),
      age = t - at,
      L = length - 23;
    if (n === 11) {
      // The long reach can cross a teammate. Keep a four-corner clamp
      // on the caught rival for the whole lift, even at point-blank range.
      for (const s of [-1, 1])
        for (const j of [-1, 1]) {
          const r = 46 + 4 * sin(13 * age);
          const corners = [
            u + s * (r - 16),
            v + j * r,
            u + s * r,
            v + j * r,
            u + s * r,
            v + j * (r - 16),
          ];
          path(corners, null, "#792f39", 8);
          path(corners, null, "#fff2a1", 4);
        }
    }
    if (length < 52) return;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.globalAlpha = clamp(min(age, end - t) * 14 + 0.12);
    if (n === 8) {
      const tips = min(64, L * 0.62);
      // The dial cord stretches between phone and victim under tension.
      const arr = [];
      for (let i = 0; i <= 20; i++) {
        const q = i / 20;
        arr.push(22 + q * (L - 19), sin(9 * PI * q + 12 * t) * 6);
      }
      path(arr, null, "#23585c", 10);
      path(arr, null, "#b2f488", 4);
      for (const sign of [-1, 1]) {
        path(
          [L - tips, -1, L - 16, sign * 11, L + 3, sign * 8],
          null,
          "#673b2a",
          14,
        );
        path(
          [L - tips, -1, L - 16, sign * 11, L + 3, sign * 8],
          null,
          "#daff84",
          8,
        );
        for (let i = 0; i < 3; i++) {
          const tx = L - 10 - i * 8;
          path([tx, sign * 9, tx + 3, sign * 3, tx + 6, sign * 9], "#fff");
        }
      }
      star(L + 4, -18, 9, "#fcf893");
    } else {
      const rope = n === 11,
        amp = min(34, L * 0.19) * sin(t * 13 + length * 0.05);
      const line = [];
      const px = (q) => mix(21, L, q),
        py = (q) => sin(q * PI) * amp;
      for (let i = 0; i <= 12; i++) line.push(px(i / 12), py(i / 12));
      const color = rope ? "#ec6255" : "#fa9370";
      path(line, null, rope ? "#7c2934" : "#823653", 22);
      path(line, null, color, 16);
      path(line, null, rope ? "#ff9b71" : "#ffd9ae", 6);
      const count = min(8, max(1, floor(L / 24)));
      for (let i = 1; i < count; i++) {
        const q = i / count;
        oval(px(q), py(q) + 5, 5, 4, "#fee7c3", "#a84051", 2);
      }
      swirl(length, 0, 30, 23, 1.22, 3.1, "#7c2934", 14);
      swirl(length, 0, 30, 23, 1.22, 3.1, color, 9);
      bulb(length - 9, -21, 8, 6, "#fec2a7", "#953647");
    }
    c.restore();
  }
  function burst(f, t, qte) {
    const q = clamp((t - f.at) / f.d),
      s = 1 - q;
    if (!s) return;
    const u = X(f),
      v = Y(f),
      r = f.r,
      x = u,
      y = v - 36;
    c.save();
    c.globalAlpha = min(1, s * 4) * (qte ? 0.48 : 1);
    if (f.type === "blast") {
      // The lion's true ring has a gap; an extra circular shock makes it
      // look impassable. Hail volleys get a single scatter per impact.
      if (f.p.card.slot === 80) {
        c.restore();
        return;
      }
      if (f.p.card.slot === 46) {
        oval(u, v, r * q, r * q * tilt, null, "#d68750", 5 * s);
        star(u, v - 11, 12 * s, "#fff9db");
        c.restore();
        return;
      }
      const radius = r * sqrt(q);
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12,
          d = radius * (0.88 + 0.15 * sin(i * 7));
        const h = sin(q * PI) * (18 + 24 * sin(i * 2.65));
        const l = 8 + 12 * s;
        const x1 = u + cos(a) * d,
          y1 = v + sin(a) * d * tilt - h;
        if (i % 3 === 0) star(x1, y1, l, "#fff399");
        else bulb(x1, y1, l, l * 0.82, "#fff3d5", "#d67b3b");
      }
      oval(u, v, radius, radius * tilt, null, f.color, 13 * s);
      oval(u, v, radius * 0.948, radius * 0.948 * tilt, null, "#fffcf2", 7 * s);
      oval(u, v, radius * 0.83, radius * 0.83 * tilt, null, "#fff9", 4 * s);
    } else if (f.type === "launch") {
      const k = sqrt(q),
        n = sparse ? 5 : 11;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + f.angle;
        const scale = 70 + sin(i * 8) * 18 + 64 * k,
          l = s * 34;
        const x1 = x + scale * cos(a),
          y1 = y + 0.81 * scale * sin(a);
        path(
          [
            x1,
            y1,
            x1 + l * cos(a - 0.28),
            y1 + l * sin(a - 0.28),
            x1 + l * cos(a + 0.28),
            y1 + l * sin(a + 0.28),
          ],
          i % 2 ? "#fff9d6" : "#ffe467",
          f.color,
          2 * s,
        );
      }
    } else if (f.type === "slam") {
      c.translate(x, y);
      c.rotate(f.angle);
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4,
          b = r * (0.18 + sqrt(q) * 0.72),
          k = 20 * s;
        const tx = cos(a) * b,
          ty = sin(a) * b;
        if (i % 2) star(tx, ty, k, "#fff");
        else
          path(
            [
              tx,
              ty,
              tx + k * 2 * cos(a + 0.21),
              ty + k * 2 * sin(a + 0.21),
              tx + k * 2 * cos(a - 0.21),
              ty + k * 2 * sin(a - 0.21),
            ],
            "#ffba2f",
            "#d2402f",
            3 * s,
          );
      }
    } else if (f.type === "throw") {
      c.translate(x, y);
      c.rotate(atan2(sin(f.angle) * tilt, cos(f.angle)));
      for (let j = 0; j < 3; j++) {
        const l = 45 + j * 18 + q * 92;
        path([l - 22, -23, l, 0, l - 22, 23], null, "#a72432", 14 * s);
        path([l - 22, -23, l, 0, l - 22, 23], null, "#ffe28d", 8 * s);
      }
    } else if (f.type === "snap") {
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4,
          b = 18 + q * 51;
        star(
          x + cos(a) * b,
          y + sin(a) * b,
          s * 17,
          i % 2 ? "#ffd08b" : "#fff",
        );
      }
    }
    c.restore();
  }
  function drop(blob, t) {
    const age = (t - blob.at) / (blob.end - blob.at);
    const x = X(blob),
      y = Y(blob, blob.z + 10);
    const a = atan2(
      blob.vy * tilt - ((67 - 220 * age) / (blob.end - blob.at)) * cos(P),
      blob.vx,
    );
    const factor = sin(PI * clamp(age));
    oval(x, Y(blob), 12 - 7 * factor, 6 - 3 * factor, "#92434461");
    c.save();
    c.translate(x, y);
    c.rotate(a);
    for (let i = 2; i >= 1; i--) {
      const r = 15 - 5 * i;
      oval(
        -i * (17 + 6 * factor),
        4 * cos(6 * age + i),
        r,
        r * 0.9,
        "#ffa1c4",
        "#b42d61",
        3,
      );
    }
    const l = 17 + 2 * factor;
    path([-29, -6, -1, -15, 4, 12, -22, 6], "#ff82a9", "#bb3060", 4);
    bulb(0, 0, l, 17, "#ff91ae", "#ba395d", 3);
    oval(-12, 0, 9, 9, "#ff91ae");
    oval(7, -7, 4, 4, "#fff");
    c.restore();
  }
  return function show(w, qte) {
    for (const p of w.pets) if (!p.dead) ribbon(p, display(p), w.t, qte);
    for (const p of w.pets) if (!p.dead) roleMarks(p, w.t);
    for (const l of w.links) tether(l, w.t);
    for (const blob of w.drops ?? []) drop(blob, w.t);
    for (const f of w.effects) burst(f, w.t, qte);
  };
}
