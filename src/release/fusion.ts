import { pose } from "../creatures";
import { parts, type Source } from "./catalog";
import { material } from "./icons";
import type { Rig } from "./scene";

const { sin, cos, min, max, PI } = Math;
const tau = PI * 2;
export const shellTiming = { hush: 2.24, burst: 2.6, reveal: 3.6 } as const;
const sat = (t: number) => min(1, max(0, t));
const ease = (t: number) => 0.5 - 0.5 * cos(PI * sat(t));
const light = "#fffde4",
  aqua = "#54ffef",
  gold = "#ffbd33";
const spectrum = [
  "#fc6597",
  "#fca341",
  "#ffea4d",
  "#4effd5",
  "#7cbfff",
  "#d893ff",
];

// Cache paths from the same vector drawings used in the material picker.
// No asynchronous image decoding during the very short opening orbit.
const icons = new Map<
  Source,
  { path: Path2D; fill: string; stroke: boolean }[]
>();
function icon(id: Source) {
  let glyph = icons.get(id);
  if (!glyph) {
    const svg = new DOMParser().parseFromString(material(id), "image/svg+xml");
    glyph = Array.from(svg.querySelectorAll("path,circle"), (el) => {
      const path = new Path2D(el.getAttribute("d") || "");
      if (el.localName === "circle")
        path.arc(
          Number(el.getAttribute("cx")),
          Number(el.getAttribute("cy")),
          Number(el.getAttribute("r")),
          0,
          tau,
        );
      return {
        path,
        fill: el.getAttribute("fill")!,
        stroke: el.localName === "path",
      };
    });
    icons.set(id, glyph);
  }
  return glyph;
}

export function ingredients(
  rig: Rig,
  pair: Source[],
  s: number,
  y: number,
  t: number,
) {
  const { fx, x, glow, oval } = rig;
  fx.save();
  fx.lineJoin = fx.lineCap = "round";
  // They hang just long enough to recognise, then trace a double spiral.
  for (const i of [0, 1]) {
    const d = i ? 1 : -1,
      tint = i ? gold : aqua;
    const point = (p: number) => {
      const u = sat((p - 0.14) / 0.46),
        theta = 2.98 * u * u;
      const r = s * (1.69 - 0.17 * ease(p / 0.17)) * (1 - u ** 3);
      return [x + d * r * cos(theta), y + r * (sin(theta) * d * 0.77 - 0.24)];
    };
    const [a, b] = point(t);
    for (let j = 14; j > 0; j--) {
      const [tx, ty] = point(t - j * 0.011);
      const [bx, by] = point(t - (j - 1) * 0.011);
      fx.beginPath();
      fx.moveTo(tx, ty);
      fx.lineTo(bx, by);
      fx.strokeStyle = tint;
      fx.lineWidth = s * 0.123 * (1 - j / 16);
      fx.stroke();
      fx.strokeStyle = light;
      fx.lineWidth *= 0.38;
      fx.stroke();
    }
    const r =
      s * (0.37 + 0.112 * sin(t * 4.77)) * (1 - ease((t - 0.47) / 0.14));
    glow(fx, a, b, 1.6 * r, tint);
    oval(fx, a, b, r, 1, "#19364d");
    oval(fx, a, b, r * 0.935, 1, tint);
    oval(fx, a, b, r * 0.831, 1, "#fffdf4");
    fx.save();
    fx.translate(a, b);
    fx.rotate(
      d * (0.26 - 0.36 * ease(t / 0.33) + 1.46 * ease((t - 0.35) / 0.25)),
    );
    fx.scale(r / 28, r / 28);
    fx.translate(-24, -24);
    fx.lineWidth = 2.4;
    fx.strokeStyle = "#123851";
    for (const p of icon(pair[i])) {
      fx.fillStyle = p.fill;
      fx.fill(p.path);
      if (p.stroke) fx.stroke(p.path);
    }
    fx.restore();
  }
  fx.restore();
}

// A small signature from each ingredient rises through the shell.
const signs: Record<Source, [string, string]> = {
  croc: ["#c4ff72", "M-10-4L-6 4L-3-4L1 5L5-4L8 4L11-4"],
  rex: ["#ff9353", "M-10 6L-4-6M-3 7L3-7M4 6L10-6"],
  crab: ["#ff7556", "M-6 8Q-8 4-3 2Q-12 0-6-8L-3-2L2-8Q7 0-3 2"],
  whale: ["#93e6ff", "M0 9Q-1-9-9-3M0 9Q2-11 10-5M0 5V-8"],
  octo: [
    "#ff9292",
    "M-9 4a4 4 0 1 0 8 0a4 4 0 1 0-8 0M0-4a3 3 0 1 0 6 0a3 3 0 1 0-6 0M9 5h.2",
  ],
  cat: ["#ffc85b", "M-4 6Q0-3 4 6Q0 9-4 6M-6-2v-1M0-5v-1M6-2v-1"],
  panda: ["#b3f27b", "M-5 8L2-7M-2 4Q3-2 9 1Q5 5-2 4M-2 2Q-8-3-6-8Q0-3-2 2"],
  bunny: ["#ffbadc", "M-3 6Q-12-9-6-9Q-2-9-3 6M3 6Q1-9 6-9Q12-9 3 6"],
  phone: [
    "#70fff3",
    "M-3 4V-7L6-9V1M-4 4a3 2 0 1 0-.01.01M5 1a3 2 0 1 0-.01.01",
  ],
  umbrella: ["#8ff4ff", "M0-8Q-12 7 0 8Q12 7 0-8Z"],
  bolt: ["#fff370", "M3-10L-8 2H0L-3 10L8-2H1Z"],
  clock: ["#ffdc6f", "M0-8a8 8 0 1 1-.01 0M0-4V0L4 2"],
  cream: ["#ffb7ea", "M0-9V9M-8-4L8 4M8-4L-8 4M-2-7L0-5L2-7M-2 7L0 5L2 7"],
  cloud: ["#c4eeff", "M-6 4Q-11 0-6-3Q-2-12 4-4Q11-4 9 3Z"],
};
const traces = new Map<Source, Path2D>();
function clues(rig: Rig, pair: Source[], s: number, y: number, p: number) {
  const { fx, x } = rig;
  fx.save();
  fx.lineCap = fx.lineJoin = "round";
  for (const i of [0, 1]) {
    const id = pair[i],
      [color, shape] = signs[id];
    let path = traces.get(id);
    if (!path) traces.set(id, (path = new Path2D(shape)));
    for (let j = 0; j < 3; j++) {
      const q = ease(p * 1.27 - 0.24 * j);
      if (q === 0) continue;
      const d = i ? 1 : -1;
      const r = s * (0.011 + 0.002 * j);
      fx.save();
      fx.globalAlpha *= min(1, q * 4);
      fx.translate(
        x + d * s * (0.29 + (0.82 + 0.16 * j) * q),
        y - s * (0.1 + q * (1.47 - 0.62 * j)),
      );
      fx.rotate(d * (0.26 + 0.28 * sin(q * 9)));
      fx.scale(r, r);
      fx.strokeStyle = "#213455";
      fx.lineWidth = 5.1;
      fx.stroke(path);
      fx.strokeStyle = j === 1 ? light : color;
      fx.lineWidth = 2.52;
      fx.stroke(path);
      fx.restore();
    }
  }
  fx.restore();
}

// Branches follow the projected egg outline, starting at the centre seal.
const branches = [
  [0, 0, -0.23, -0.29, -0.14, -0.39, -0.33, -0.64, -0.25, -0.78, -0.3, -1.02],
  [-0.27, -0.55, -0.48, -0.56, -0.57, -0.73],
  [0, 0, 0.17, -0.27, 0.41, -0.38, 0.34, -0.49, 0.64, -0.558],
  [0, 0, 0.19, 0.34, 0.41, 0.25, 0.52, 0.39, 0.82, 0.26],
  [0.52, 0.39, 0.43, 0.49, 0.587, 0.799],
  [0, 0, -0.233, 0.286, -0.45, 0.217, -0.578, 0.412, -0.81, 0.31],
  [-0.233, 0.286, -0.144, 0.54, -0.297, 0.665, -0.185, 0.867, -0.285, 1.06],
];
function cracks(
  rig: Rig,
  x: number,
  y: number,
  r: number,
  p: number,
  tint: string,
) {
  const { fx, glow, spark } = rig;
  fx.save();
  fx.translate(x, y);
  fx.scale(r, r);
  fx.lineCap = fx.lineJoin = "round";
  fx.beginPath();
  branches.forEach((line, i) => {
    const q = sat(p * 1.47 - (i === 1 || i === 4 ? 0.46 : 0.028 * i));
    const n = q * (line.length / 2 - 1);
    fx.moveTo(line[0], line[1]);
    for (let j = 0; j < n; j++) {
      const f = min(1, n - j),
        k = j * 2;
      fx.lineTo(
        line[k] + f * (line[k + 2] - line[k]),
        line[k + 1] + f * (line[k + 3] - line[k + 1]),
      );
    }
  });
  fx.strokeStyle = "#36314d";
  fx.lineWidth = 0.046 + 0.016 * p;
  fx.stroke();
  fx.strokeStyle = tint;
  fx.lineWidth = 0.033 * p;
  fx.stroke();
  fx.strokeStyle = "#fffefc";
  fx.lineWidth = 0.017 * p;
  fx.stroke();
  fx.restore();
  glow(fx, x, y, r * 0.68 * p, tint);
  spark(x, y, r * p * 0.45, light);
}

function corona(
  rig: Rig,
  x: number,
  y: number,
  s: number,
  star: number,
  p: number,
) {
  const { bg, glow, oval } = rig;
  const tint = star === 5 ? "#ffbcff" : star === 4 ? gold : aqua;
  glow(bg, x, y, s * 2.63, tint);
  const count = star >= 4 ? 24 : 14;
  bg.save();
  bg.translate(x, y);
  bg.rotate(0.25 * p);
  // Bake opacity into the stops. A gradient with a separate alpha multiplier
  // can compile a new GPU pipeline on the very first burst.
  const opacity = star >= 4 ? "85" : "4d";
  for (let i = 0; i < count; i++) {
    const length = s * (i % 2 ? 2.57 : 4.28);
    bg.rotate(tau / count);
    bg.beginPath();
    bg.moveTo(0, 0);
    bg.lineTo(-length * 0.058, length);
    bg.lineTo(length * 0.058, length);
    const color = i % 2 ? light : star === 5 ? spectrum[(i / 2) % 6] : tint;
    const ray = bg.createLinearGradient(0, s, 0, length);
    ray.addColorStop(0, color + opacity);
    ray.addColorStop(1, color + "00");
    bg.fillStyle = ray;
    bg.fill();
  }
  bg.restore();
  oval(bg, x, y, s * 1.43, 1, "#fffeddba");
  oval(bg, x, y, s * 1.49, 1, light, s * 0.023);
  if (star >= 4) {
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12 - p;
      oval(
        bg,
        x,
        y,
        s * 1.6,
        1,
        star === 5 ? spectrum[i % 6] : gold,
        s * 0.069,
        a,
        a + 0.445,
      );
    }
  }
}

function shatter(
  rig: Rig,
  x: number,
  y: number,
  s: number,
  p: number,
  star: number,
) {
  const { fx, oval, spark } = rig;
  fx.save();
  const q = 1 - (1 - p) ** 2;
  oval(fx, x, y, s * (0.47 + 3.39 * q), 1, "#fffcd9", s * 0.105 * (1 - p));
  for (let i = 0; i < 28; i++) {
    const a = 2.4 * i;
    const r = (0.7 + q * (1.23 + 0.56 * sin(i))) * s;
    const tx = x + cos(a) * r,
      ty = y + sin(a) * r - s * (q * 1.28 - p * p * 1.86);
    if (i % 2 === 1) {
      spark(tx, ty, s * 0.23 * (1 - p), star === 5 ? spectrum[i % 6] : light);
      continue;
    }
    fx.save();
    fx.translate(tx, ty);
    fx.rotate(a + p * 7);
    fx.scale((1 - p) * s * (0.53 + Math.abs(sin(i))), s * (1 - p));
    fx.beginPath();
    fx.moveTo(-0.17, -0.09);
    fx.lineTo(0.18, -0.16);
    fx.quadraticCurveTo(0.17, 0.12, -0.04, 0.22);
    fx.closePath();
    fx.fillStyle = i % 3 ? light : i % 4 === 0 ? gold : aqua;
    fx.fill();
    fx.lineWidth = 0.023;
    fx.strokeStyle = "#3b365d";
    fx.stroke();
    fx.restore();
  }
  fx.restore();
}

function beam(
  rig: Rig,
  s: number,
  top: number,
  bottom: number,
  t: number,
  tint: string,
  intensity: number,
) {
  const { bg, x, spark } = rig;
  const height = bottom - top;
  const rising = bg.createLinearGradient(0, bottom, 0, top);
  const alpha = Math.round(64 + 124 * intensity).toString(16);
  rising.addColorStop(0, tint + alpha);
  rising.addColorStop(1, tint + "00");
  bg.save();
  bg.fillStyle = rising;
  bg.beginPath();
  bg.moveTo(x - s * 0.96, bottom);
  bg.lineTo(x - s * 0.46, top);
  bg.lineTo(x + s * 0.46, top);
  bg.lineTo(x + s * 0.96, bottom);
  bg.closePath();
  bg.fill();
  for (let i = 0; i < 4 + 12 * intensity; i++) {
    const p = (i * 0.618 + t * 0.97) % 1;
    const a = x + s * (0.96 - 0.38 * p) * cos(t * 2.4 + i * 3.42 + p);
    const b = bottom - p * height;
    const r = sin(p * PI) * s;
    if (i % 3 === 0) spark(a, b, r * 0.087, light);
    else bg.fillRect(a, b, r * 0.028, r * 0.19);
  }
  bg.restore();
}

// Foil pieces arc out from behind the landing creature. They stay on the
// rear layer so even small faces and five-star ornaments remain readable.
export function celebrate(
  rig: Rig,
  star: number,
  foot: number,
  s: number,
  age: number,
) {
  if (star < 4 || age >= 1.61) return;
  const { x, bg, glow } = rig;
  const count = star === 4 ? 21 : 38;
  const p = sat(age / 1.61);
  if (p < 0.64)
    glow(
      bg,
      x,
      foot - s * 1.41,
      s * (2.08 - 2.71 * p),
      star === 4 ? gold : "#ff9ddd",
    );
  bg.save();
  for (let i = 0; i < count; i++) {
    const q = sat((p - (i % 5) * 0.022) * 1.14);
    if (q === 0 || q === 1) continue;
    const a =
      x +
      (i % 2 ? 1 : -1) * s * (0.35 + 1.79 * q + 0.57 * sin(41 * i)) +
      0.087 * s * sin(q * 11 + i);
    const b = foot - s * (0.76 + q * (9.97 + 2.04 * cos(i * 9) - 10.83 * q));
    bg.save();
    bg.globalAlpha = 1 - q ** 5;
    bg.translate(a, b);
    bg.rotate(i + q * 5);
    bg.scale(s * 0.094, s * 0.094 * (0.14 + 0.86 * Math.abs(cos(12 * q + i))));
    bg.fillStyle = i % 4 === 0 ? light : star === 5 ? spectrum[i % 6] : gold;
    bg.fillRect(-0.31, -0.73, 0.62, 1.46);
    bg.restore();
  }
  bg.restore();
}

export function incubator(rig: Rig) {
  let previous = "",
    pair: Source[] = [];
  // The controls collapse as fusion starts on mobile. Keep the last egg
  // transform in screen space so the first animated frame still lines up.
  const start = { w: 0, y: 0, ey: 0, yaw: 0, r: 0 };
  return function machine(age: number, yaw: number, id = "", star = 1) {
    const {
      w,
      h,
      x,
      y,
      gl,
      bg,
      fx,
      glow,
      shadow,
      stars,
      oval,
      spark,
      flash,
      reduced,
    } = rig;
    const idle = age < 0;
    const inherit = !idle && !reduced && start.w === w;
    const begin = inherit ? 1 - ease(age / 0.81) : 0;
    const size = min(w * 0.215, h * 0.17);
    const s = size + (start.r - size) * begin;
    if (id !== previous) {
      pair = id ? parts(id) : [];
      previous = id;
    }
    // Audio falls quiet before impact. Keep the chamber on its own clock
    // even if we're still preparing a model on a slow device.
    const t = idle ? rig.t : reduced ? 1.34 : age;
    const burst = age - shellTiming.burst;
    const spin = rig.t;
    const platform = y + (start.y - y) * begin;
    const hover = y - s * (1.766 + 0.081 * sin(t * 2.27));
    const target = min(
      y - s * (1.766 + 0.211 * ease((t - 0.6) / 1.38)),
      h * 0.405,
    );
    const ey = idle ? hover : target + (start.ey - target) * begin;
    const tint = star === 5 ? "#fb8aff" : star === 4 ? gold : aqua;
    if (!idle) {
      bg.save();
      bg.globalAlpha = 0.71 * ease(age / 0.83);
      bg.fillStyle = "#14163e";
      bg.fillRect(0, 0, w, h);
      bg.restore();
    }
    // A faint idle beam lets the browser prepare its gradient before the
    // first hatch and keeps the light continuous as the controls collapse.
    beam(
      rig,
      s,
      ey,
      platform - s * 0.32,
      spin,
      idle || t < 1.36 ? aqua : tint,
      ease(age / 0.38),
    );
    shadow(x, y, s * (1.74 - 0.34 * begin));
    gl.draw("pod", x, platform - s * 1.17, s, spin, spin * 0.216, 0.267);
    glow(bg, x, ey, s * 1.95, "#c2ffff");
    if (idle || age < 1.68) {
      for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3 + spin * 1.49;
        oval(
          sin(a) > 0 ? fx : bg,
          x,
          ey + s * 0.178,
          s * 1.248,
          0.218,
          "#edfffa",
          2,
          a,
          a + 1.035,
        );
        spark(
          x + cos(a) * 1.248 * s,
          ey + s * (0.178 + 0.273 * sin(a)),
          s * 0.088,
          "#ffffcf",
        );
      }
      stars(x, ey, s * 1.4, 15, "#fff1ac");
    }
    if (idle) {
      start.w = w;
      start.y = y;
      start.ey = ey;
      start.r = s;
      start.yaw = yaw + 0.117 * sin(t);
      gl.draw("egg", x, ey, s, t, start.yaw, 0.084);
      return;
    }
    if (burst < 0) {
      let pulse = 0;
      if (!reduced)
        for (const beat of [0.6, 0.91, 1.36]) {
          const p = sat((age - beat) / 0.39);
          if (!(p > 0 && p < 1)) continue;
          pulse += sin(PI * p) * (1 - p) * 0.26;
          oval(bg, x, ey, s * (1 + p * 1.49), 1, light, s * 0.079 * (1 - p));
          oval(bg, x, ey, s * (0.86 + p * 1.5), 1, tint, s * 0.024 * (1 - p));
        }
      const q = reduced ? 0 : ease((t - 0.6) / 1.08);
      const tx =
        x + s * 0.045 * q * (1 - ease((t - 2.08) / 0.16)) * sin(t * 64);
      // Draw the cracks and the shell inward together, then spring apart.
      const charge = reduced
        ? 0
        : sat(
            (age - shellTiming.hush) / (shellTiming.burst - shellTiming.hush),
          );
      const squeeze = sin(PI * charge);
      const ty = ey - s * 0.115 * squeeze;
      const r =
        s * (1 + pulse + 0.086 * q - 0.09 * squeeze + 0.074 * charge ** 3);
      const p = ease((age - 1.68) / 0.56);
      const angle = inherit
        ? start.yaw - tau * Math.round(start.yaw / tau)
        : yaw;
      gl.draw("egg", tx, ty, r, spin, angle * (1 - q) + tau * q, 0.084);
      if (pair.length && age <= 0.6)
        ingredients(rig, pair, s, ey, reduced ? 0.12 : age);
      if (p > 0) {
        glow(bg, x, ty, s * (1.94 + 0.58 * charge), tint);
        cracks(rig, tx, ty, r, p, tint);
        if (pair.length && charge < 1) {
          fx.save();
          fx.globalAlpha = 1 - charge;
          clues(rig, pair, s * (1 - 0.44 * charge), ty, reduced ? 1 : p);
          fx.restore();
        }
        if (charge > 0) {
          oval(
            fx,
            x,
            ty,
            s * (1.8 - charge * 1.7),
            1,
            light,
            s * 0.04 * squeeze,
          );
          flash(0.37 * charge ** 4);
        }
        if (star >= 4)
          for (let i = 0; i < 12; i++) {
            const a = (tau * i) / 12 + p * 0.7 + charge;
            const rad = s * (1.77 + 0.14 * cos(a * 2) - 0.41 * squeeze);
            oval(
              bg,
              x,
              ey,
              rad,
              1,
              star === 5 ? spectrum[i % 6] : gold,
              s * 0.041 * p,
              a,
              a + 0.368,
            );
          }
      }
      return;
    }
    const progress = reduced ? 1 : sat(burst / 0.7);
    corona(rig, x, ey, s, star, reduced ? 1 : burst);
    const split = progress / 0.69;
    if (split < 1)
      gl.draw("egg", x, ey, s * 1.16 * (1 - split), spin, 0, 0.084, split);
    if (progress < 1) shatter(rig, x, ey, s, progress, star);
    let silhouette;
    if (id && (burst > 0.06 || reduced)) {
      const [yaw, pitch] = pose(id);
      const q = reduced ? 1 : ease((burst - 0.06) / 0.5);
      const lift = reduced ? 1 : ease((burst - 0.12) / 0.88);
      const r = min(w / 3.89, h / 4.57) * (0.8 * q + 0.08 * lift);
      const cy = ey - (0.029 + 0.25 * lift) * s;
      silhouette = { id, width: w, y: cy, size: r };
      gl.draw(
        id,
        x,
        cy,
        r,
        rig.t,
        yaw + 0.22 + 0.19 * (1 - lift),
        pitch,
        0,
        0,
        star,
        false,
        true,
      );
    }
    stars(x, ey, s * 1.72, star >= 4 ? 46 : 21, star === 4 ? gold : light);
    flash(0.84 * (1 - sat(burst / 0.29)) + 0.78 * ease((burst - 0.86) / 0.14));
    return silhouette;
  };
}
