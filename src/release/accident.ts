import type { Rig } from "./scene";
import { ingredients } from "./fusion";
const { sin, cos, min, max, PI } = Math;
const ramp = (t: number) => min(1, max(0, t));
// Stagger the spray across depths and flight paths on both sides.
const launch = [
  [0, 3.1, 8.2, 0.145],
  [0.044, 5.35, 6.9, 0.22],
  [0.009, 7.4, 4.68, 0.236],
  [0.032, 6.43, 0.98, 0.348],
  [0.127, 3.84, 6.23, 0.213],
  [0.15, 6.02, 2.89, 0.149],
];

// Timeline is sampled, never queued: skip, tab suspension and replay leave
// neither timers nor half-finished animations in the following scene.
export function accident(rig: Rig, age: number) {
  const {
    w,
    h,
    x,
    y,
    bg,
    fx,
    gl,
    reduced,
    oval,
    glow,
    shadow,
    spark,
    stars,
    flash,
  } = rig;
  const s = min(0.215 * w, 0.17 * h),
    cy = y - s * 1.92;
  const t = reduced
    ? age < 1.35
      ? 1
      : age < 2.65
        ? 1.95
        : age < 4.45
          ? 3.2
          : 5.9
    : age;
  const charge = ramp(t / 1.35),
    danger = ramp((t - 1.35) / 1.3),
    burst = t - 2.65;
  const alarm = burst < 0 && danger > 0,
    shake = reduced ? 0 : danger * danger * (1 - ramp(burst / 0.3));
  const px = x + sin(81 * t) * s * 0.055 * shake,
    py = y + cos(93 * t) * s * 0.03 * shake;
  const dim = 1 - ramp((burst - 1.12) / 1.08);
  const motor = rig.t;
  const beam = alarm ? "#ff7352" : "#49fff2";
  bg.save();
  const shade = bg.createRadialGradient(
    x,
    cy,
    s * 0.35,
    x,
    cy,
    max(w, h) * 0.74,
  );
  shade.addColorStop(0, "#25397822");
  shade.addColorStop(1, alarm ? "#970e2e" : "#131e4e");
  bg.globalAlpha = dim;
  bg.fillStyle = shade;
  bg.fillRect(0, 0, w, h);
  bg.restore();
  shadow(x, y, s * 1.65);
  gl.draw(
    "pod",
    px,
    py - 1.17 * s,
    s,
    t,
    t * (0.2 + 0.19 * charge + 0.38 * danger),
    0.267,
  );
  if (burst < 0) {
    // The two scan gates climb the cylinder as the reactor spins up.
    glow(bg, x, cy, s * (1.5 + charge), beam);
    const scan = bg.createLinearGradient(0, cy - 1.74 * s, 0, y);
    scan.addColorStop(0, beam + "00");
    scan.addColorStop(1, beam + "be");
    bg.fillStyle = scan;
    bg.fillRect(px - 1.05 * s, cy - 1.74 * s, 2.1 * s, 3.4 * s);
    for (let i = 0; i < 2; i++) {
      const q = (0.5 * i + motor * 0.82 + 0.44 * danger) % 1;
      const row = py - s * (0.37 + 3.1 * q);
      oval(bg, px, row, 1.06 * s, 0.207, "#e7fff9", 2, PI, 2 * PI);
      oval(fx, px, row, 1.06 * s, 0.207, beam, 2, 0, PI);
    }
    for (let i = 0; i < 21; i++) {
      const p = (i * 0.618 + motor * 0.5 + t * t * 0.176) % 1;
      const a = i * 17 + motor;
      spark(
        px + s * 1.16 * cos(a),
        py - s * (0.37 + p * 3),
        s * 0.066 * sin(PI * p),
        i % 3 ? beam : "#ffffcd",
      );
    }
    if (alarm) {
      // Two red beacons flank the failing chamber.
      const k = 0.5 + 0.5 * cos(danger * PI * 5);
      for (const d of [-1, 1]) {
        const a = px + d * s * 1.56,
          b = cy - s * (0.45 + 0.09 * k);
        glow(fx, a, b, s * (0.84 + 0.14 * k), "#ff4126");
        fx.save();
        fx.translate(a, b);
        fx.scale(s * 0.36, s * 0.36);
        fx.lineJoin = fx.lineCap = "round";
        fx.beginPath();
        fx.moveTo(0, -1);
        fx.lineTo(-0.91, 0.64);
        fx.lineTo(0.91, 0.64);
        fx.closePath();
        fx.fillStyle = "#ec393d";
        fx.fill();
        fx.strokeStyle = "#fff5c6";
        fx.lineWidth = 0.138;
        fx.stroke();
        fx.beginPath();
        fx.moveTo(0, -0.44);
        fx.lineTo(0, 0);
        fx.stroke();
        oval(fx, 0, 0.32, 0.097, 1, "#fffbdc");
        fx.restore();
      }
    }
  }
  if (burst >= 0 && burst < 1.86) {
    const q = ramp(burst / 0.86);
    const fade = 1 - ramp((burst - 0.5) / 1.34);
    glow(bg, x, cy, s * 2.36 * fade, "#ffad49");
    if (q < 1) {
      const k = 1 - (1 - q) ** 3;
      oval(bg, x, cy, s * (0.32 + 4 * k), 0.8, "#fff1af", s * 0.19 * (1 - q));
      oval(bg, x, cy, s * (0.2 + 2.9 * k), 0.8, "#ffffff", s * 0.084 * (1 - q));
      stars(x, cy, s * 2.6, 42, "#ffc536", q);
      flash(0.92 * (1 - ramp(burst * 3.6)));
    }
    for (let i = 0; i < 22; i++) {
      const u = burst * 0.78 + i * 0.618;
      const p = u % 1;
      spark(
        x + s * (1.54 * sin(i * 4) + 0.23 * sin(4 * u)),
        cy + s * (3.97 * p - 2.78),
        s * 0.102 * fade * sin(p * PI),
        i % 2 ? "#ffd574" : "#a5fffa",
      );
    }
    for (const d of [-1, 1])
      for (const [delay, vx, vy, size] of launch) {
        const p = (burst - delay - 0.027 * d) / (1.08 + 0.096 * d);
        if (p <= 0) continue;
        const a = x + s * p * vx * d,
          b = cy - s * p * (vy + d * 0.46 - 3.5 * p);
        if (a < -s || a > w + s || b < -s || b > h + s) continue;
        const r = s * size * (1 + p * 0.47);
        bg.beginPath();
        bg.moveTo(a, b);
        bg.lineTo(
          a - d * s * vx * min(p, 0.108),
          b + s * min(p, 0.108) * (vy + d * 0.46 - 7 * p),
        );
        bg.lineCap = "round";
        bg.lineWidth = r * 0.47;
        bg.strokeStyle = "#fff9b497";
        bg.stroke();
        gl.draw("egg", a, b, r, t, p * 11 + vx, p * 9);
      }
  }
  const flight = ramp((t - 3.25) / 1.09);
  if (flight < 1) {
    const lift = ramp(burst / 0.64);
    const origin = cy - s * (0.26 * (1 - charge) ** 2 + lift * 0.48);
    const path = (p: number) => origin - s * p * (0.85 + p * 1.97);
    const a = px + flight * w * 0.66,
      b = path(flight) + 0.067 * s * sin(motor * 2.51);
    const r = s * (0.718 + charge * 0.125 + 0.12 * lift) * (1 - flight * 0.95);
    if (flight > 0)
      for (let i = 1; i <= 16; i++) {
        const p = max(0, flight - i * 0.016);
        spark(px + p * w * 0.66, path(p), s * (17 - i) * 0.009, "#ffe76d");
      }
    glow(bg, a, b, 2 * r, "#ffcd46");
    gl.draw(
      "core",
      a,
      b,
      r,
      motor,
      charge * 1.09 + danger * danger * 6.2 + lift * 4.9 + flight * 8,
      0.26 * sin(t * 4),
    );
    if (t < 0.76)
      ingredients(rig, ["croc", "phone"], s, b + 0.26 * s, 0.17 + t * 0.58);
  }
  if (t > 3.81) {
    for (const d of [-1, 1, 0]) {
      const delay = d === -1 ? 0 : d === 1 ? 0.135 : 0.25;
      const p = (t - 3.81 - delay) / 0.64;
      if (p <= 0) continue;
      const land = ramp(p),
        settle = ramp((p - 1) / 0.7),
        r = s * (d ? 0.502 : 0.611);
      const a = x + d * s * (1.04 + 0.39 * (1 - land)),
        b = y - s * (d ? 0.997 : 0.91);
      const drop =
        (1 - land ** 2) * h * 0.79 +
        s * 0.29 * Math.abs(sin(2 * PI * settle)) * (1 - settle);
      const row = b - drop - s * 0.034 * sin(t * 4 + d);
      glow(bg, a, row, r * 1.66, "#fff5c1");
      if (p > 1 && settle < 1)
        oval(
          fx,
          a,
          b + r,
          r * (0.49 + 1.3 * settle),
          0.21,
          "#fffcda",
          s * 0.053 * (1 - settle),
        );
      gl.draw("egg", a, row, r, t, -d * 0.29 + (1 - land) * 4, 0.12);
      stars(a, row, r * 1.18, 6, "#fff9aa");
    }
  }
}
