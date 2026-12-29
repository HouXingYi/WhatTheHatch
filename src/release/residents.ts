import { giant } from "../creatures";
import { repairs } from "./equipment";
import type { Save } from "./progress";
import type { Rig } from "./scene";

const { sin, cos, min, max, PI } = Math;
const clamp = (t: number) => min(1, max(0, t));
const step = (t: number) => 0.5 - 0.5 * cos(PI * clamp(t));
const pulse = (t: number) => sin(PI * clamp(t));
const between = (t: number, start: number, end: number, ramp: number) =>
  step((t - start) / ramp) * step((end - t) / ramp);
const phone = "croc-phone",
  snooze = "clock-panda";

function heart(rig: Rig, x: number, y: number, r: number, tilt: number) {
  const { fx } = rig;
  fx.save();
  fx.translate(x, y);
  fx.scale(r, r);
  fx.rotate(tilt);
  fx.beginPath();
  fx.moveTo(0, 1);
  fx.bezierCurveTo(-1.83, -0.22, -0.79, -1.52, 0, -0.63);
  fx.bezierCurveTo(0.79, -1.52, 1.83, -0.22, 0, 1);
  fx.lineWidth = 0.19;
  fx.strokeStyle = "#fff9dd";
  fx.stroke();
  fx.fillStyle = "#ff6378";
  fx.fill();
  fx.restore();
}

export function affection(
  rig: Rig,
  mode: string,
  x: number,
  y: number,
  r: number,
  age: number,
) {
  const { fx, stars, oval, w, h, reduced } = rig;
  r = min(r, w * 0.304);
  const ceiling = min(0.255 * h, 89);
  if (mode === "head") {
    for (let i = 0; i < 3; i++) {
      const p = clamp((age - i * 0.139) / 0.9);
      if (p > 0 && p < 1)
        heart(
          rig,
          x + (i - 1) * r * (0.51 + 0.45 * p),
          max(ceiling, y - r * 1.24) +
            r * (0.27 - 0.38 * p + (i === 1 ? -0.12 : 0.1)),
          r * (i === 1 ? 0.148 : 0.096) * sin(PI * p),
          0.24 * (i - 1),
        );
    }
  } else if (mode === "side") {
    for (const d of [-1, 1]) {
      const a = d > 0 ? 0 : PI;
      for (let i = 0; i < 3; i++) {
        const q = clamp((age - i * 0.124) / 0.8);
        if (q > 0 && q < 1)
          oval(
            fx,
            x + d * r * (0.58 + 0.3 * q),
            y,
            r * (0.53 + 0.12 * q),
            1.14,
            i % 2 ? "#74ffe3" : "#fffbd4",
            r * 0.052 * sin(PI * q),
            a - 0.49,
            a + 0.49,
          );
      }
    }
  } else if (reduced)
    heart(rig, x + r * 0.88, max(ceiling, y - r * 0.41), r * 0.16, 0.15);
  else stars(x, y, r * 1.36, 17, "#ffe255", age);
}

function facilities(rig: Rig, s: Save, elapsed: number) {
  if (!repairs.some(([id]) => s.book[id])) return;
  const { t, w, h, x, gl, glow, oval, bg, spark } = rig;
  const spacing = min(w * 0.184, h * 0.204),
    r = spacing * 0.323;
  const y = h * 0.308;
  bg.save();
  bg.lineCap = "round";
  bg.beginPath();
  bg.moveTo(x - 1.5 * spacing, y + 0.86 * r);
  bg.lineTo(x + 1.5 * spacing, y + 0.86 * r);
  bg.strokeStyle = "#133051ad";
  bg.lineWidth = 0.25 * r;
  bg.stroke();
  bg.strokeStyle = "#82ffff";
  bg.lineWidth = 0.065 * r;
  bg.stroke();
  for (const [i, [id, prop, tint]] of repairs.entries()) {
    const a = x + (i - 1.5) * spacing;
    const lit = s.book[id];
    const b = y + 0.86 * r;
    oval(bg, a, b + 0.074 * r, 0.77 * r, 0.35, "#173656");
    oval(bg, a, b, 0.691 * r, 0.27, lit ? tint : "#7399be");
    oval(bg, a, b, 0.521 * r, 0.215, "#192947");
    if (!lit) continue;
    const wake = step((elapsed - 0.124 * i) / 0.58);
    if (wake < 0.01) continue;
    const row = b - r * (1.24 + 0.092 * sin(t * 2 + i)) * wake;
    glow(bg, a, row, r * 1.92, tint);
    if (wake < 1) oval(bg, a, b, r * (0.56 + wake), 0.28, tint, 3 * (1 - wake));
    gl.draw(prop, a, row, r * wake, t, 0.28 * sin(t * 1.1 + i), 0.12);
    for (let j = 0; j < 3; j++) {
      const p = (t * 0.53 + j / 3) % 1;
      spark(
        a + r * (0.74 + 0.14 * sin(i + p * 4)) * (j % 2 ? 1 : -1),
        b - p * r * 2.16,
        r * 0.16 * sin(p * PI),
        j ? tint : "#fff5af",
      );
    }
  }
  bg.restore();
}

function cue(rig: Rig, text: string, x: number, y: number, r: number) {
  if (r < 2) return;
  const { fx } = rig;
  fx.save();
  fx.font = "900 " + r + "px sans-serif";
  fx.textAlign = "center";
  fx.textBaseline = "middle";
  fx.lineJoin = "round";
  fx.lineWidth = r * 0.219;
  fx.strokeStyle = "#183756";
  fx.strokeText(text, x, y);
  fx.fillStyle = text === "!" ? "#ffdc4d" : "#fff9da";
  fx.fillText(text, x, y);
  fx.restore();
}

export function residents(rig: Rig) {
  const places: { x: number; y: number; id: string; r: number }[] = [];
  let start = 0,
    last = -1,
    prev = -1,
    lineup = "";
  function lab(s: Save, home = true, sound?: (id: string) => void) {
    const { x, y, w, h, t, gl, reduced, shadow, stars } = rig;
    const key = s.team.join("|") + home + reduced;
    if (key !== lineup || t - last > 0.23 || t < last) {
      lineup = key;
      start = t;
      prev = -1;
    }
    last = t;
    const elapsed = reduced ? 7 : t - start;
    if (home) facilities(rig, s, elapsed);
    const duet = home && s.team.includes(phone) && s.team.includes(snooze);
    // Put the panda's raised paw next to the ringing crocodile. Screen
    // positions never change the saved battle lineup or formation.
    const order = duet
      ? [snooze, phone, ...s.team.filter((id) => id !== snooze && id !== phone)]
      : s.team;
    const time = elapsed % 24;
    if (prev > time) prev = -1;
    if (duet && !reduced) {
      if (prev < 1.48 && time >= 1.48) sound?.(phone);
      if (prev < 3.46 && time >= 3.46) sound?.(snooze);
    }
    prev = time;
    const spacing = min(w * 0.31, h * 0.33),
      r = min(w * 0.144, h * 0.148);
    const contact = duet ? between(time, 2.64, 4.69, 0.78) : 0;
    const ring = duet ? between(time, 1.48, 3.5, 0.24) : 0;
    const hit = duet ? pulse((time - 3.405) / 0.47) : 0;
    const swap = between(time, 9.2, 18.4, 2.24);
    const walk = sin(swap * PI);
    const actors = order
      .map((id, i) => {
        const big = giant(id),
          phase = t + 3.85 * i;
        const greet = between(time, duet ? 5.3 : 0.6, duet ? 8.45 : 4.2, 0.72);
        const greetBeat = greet * max(0, sin(time * 5 - i * 1.62));
        const rest = i === 2 ? between(time, 12.1, 16.6, 0.92) : 0;
        const nap =
          duet && i === 0
            ? max(
                between(time > 23 ? time - 24 : time, -0.7, 2.54, 0.53),
                between(time, 4.54, 6.12, 0.43),
              )
            : rest;
        const direction = i === 0 ? 1 : i === 1 ? -1 : 0;
        const lane = i + (swap + contact * 0.18) * direction;
        const yaw =
          (1 - lane) * 0.62 +
          0.24 * sin(phase * 0.75) * (1 - contact) +
          direction * (greet * 0.32 + walk * 0.68) -
          (i === 0 ? contact * 0.42 : 0) -
          (i === 1
            ? contact * 0.66 + ring * (0.29 + 0.116 * sin(time * 34))
            : 0);
        const row =
          (0.044 - 0.105 * Math.abs(lane - 1)) *
          (1 - contact * Math.abs(direction));
        const a =
          x +
          (lane - 1) * spacing +
          0.089 * r * sin(phase * 0.84) * (1 - contact);
        const foot =
          y +
          h * row +
          0.116 * r * cos(phase * 0.73) * (1 - contact) +
          (i === 0 ? 0.064 * r * contact : 0) +
          r * walk * (i === 0 ? 0.44 : i === 1 ? -0.93 : 0);
        const hop =
          (0.118 * max(0, sin(phase * 2) - 0.46) +
            greetBeat * 0.24 +
            0.19 * walk * Math.abs(sin(time * 9))) *
          (1 - nap);
        const size =
          r *
          (big ? 0.436 : 0.655) *
          (1 -
            0.082 * nap +
            (i === 0 ? 0.052 * walk : i === 1 ? -0.113 * walk : 0));
        const press = duet && i === 0 ? between(time, 2.94, 3.59, 0.19) : 0;
        const ringing = i === 1 ? ring : 0;
        // The crocodile is sculpted with its lid closed at act=1.
        const close =
          duet && i === 1
            ? step((time - 3.35) / 0.14) * step((4.97 - time) / 0.64)
            : 0;
        const act = max(
          greetBeat,
          press,
          close,
          ringing * (0.14 + 0.14 * sin(time * 27)),
          max(0, sin(phase * 1.44)) ** 9 *
            (1 - nap) *
            (1 - contact) *
            (1 - ringing),
        );
        const b =
          foot -
          size * (big ? 2 : 1.26) -
          r * (hop + (i === 0 ? press * 0.13 : i === 1 ? -hit * 0.081 : 0));
        return {
          a,
          b,
          id,
          foot,
          yaw,
          size,
          phase,
          act,
          nap,
          greetBeat,
          ringing,
        };
      })
      .sort((l, r) => l.foot - r.foot);
    places.length = 0;
    for (const {
      a,
      b,
      id,
      foot,
      yaw,
      size,
      phase,
      act,
      nap,
      greetBeat,
      ringing,
    } of actors) {
      shadow(a, foot, r * 0.802);
      gl.draw(
        id,
        a,
        b,
        size,
        phase,
        yaw,
        0.142 + 0.24 * nap,
        act,
        0,
        s.book[id].star,
        true,
      );
      places.push({ x: a, y: b, id, r });
      if (nap > 0.15)
        for (let j = 0; j < 2; j++) {
          const q = (time * 0.69 + j * 0.42) % 1;
          cue(
            rig,
            "Z",
            a + r * (0.48 + 0.34 * q),
            b - r * (0.76 + 0.56 * q),
            r * 0.41 * nap * sin(q * PI),
          );
        }
      if (ringing > 0.04)
        cue(
          rig,
          "♫",
          a + r * 0.66,
          b - r * (1 + 0.096 * sin(time * 13)),
          r * 0.58 * ringing,
        );
      if (duet && id === snooze && time > 2.24 && time < 2.92)
        cue(
          rig,
          "!",
          a - r * 0.41,
          b - r * 1.12,
          r * 0.62 * pulse((time - 2.24) / 0.68),
        );
      if (greetBeat > 0.03)
        heart(
          rig,
          a,
          b - r * (0.96 + 0.22 * greetBeat),
          r * 0.206 * greetBeat,
          0.15,
        );
    }
    if (hit > 0.001) {
      rig.spark(x - spacing * 0.473, y - r * 0.95, r * 0.44 * hit, "#fff28d");
      stars(
        x - spacing * 0.49,
        y - r,
        r * 0.7,
        13,
        "#ffca30",
        (time - 3.405) / 0.47,
      );
    }
  }
  return { lab, places };
}
