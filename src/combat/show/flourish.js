// Comic silhouettes for the moment the fighter tenses. All coordinates are
// relative to the projection of its chest. Only the active move is evaluated.
import {
  ink,
  white,
  lemon,
  sky,
  sides,
  clamp,
  pop,
  shape,
  oval,
  place,
  mirror,
  flare,
  shine,
} from "./ink";
import { roleFlourishes } from "./role-flourish";
const { sin, cos, max, PI } = Math,
  TAU = PI * 2;
function taro(c, t, front) {
  // Two continuous sweeps pass alternately behind and in front of the body.
  for (let i = 0; i < 2; i++) {
    const a = t * (5 + 8 * t) + PI * i;
    const p = new Path2D();
    for (let j = 0; j < 28; j++) {
      const phase = (PI * j) / 27 + (front ? 0 : PI);
      const r = 150 + 20 * cos(phase - a);
      const x = cos(phase) * r,
        y = 47 + sin(phase) * 41 - 26 * cos(phase) - i * 19;
      p.lineTo(x, y);
    }
    shape(c, p, null, "#5e317e", 17);
    shape(c, p, null, i ? "#d98aff" : "#ffd493", 11);
    shape(c, p, null, white, 4);
    const forward = sin(a) > 0;
    if (forward === front) {
      const x = cos(a) * 171,
        y = 47 + sin(a) * 41 - 26 * cos(a) - 19 * i;
      oval(c, x, y, 17, 17, i ? "#f0458a" : "#8b46ce");
      shine(c, x - 5, y - 6, 7);
    }
  }
  if (!front)
    mirror(c, (side) =>
      place(c, 132, -46 + 19 * cos(9 * t + side), t * 7, 0.94, () => {
        shape(
          c,
          "M -35 0 C -36 -47 34 -50 36 -5 C38 42 -26 43 -24 1 C-22 -23 16 -21 15 1 C15 17 -10 15 -9 1 C-6 10 7 5 4 -2 C-2 -14 -18 0 -9 11 C11 32 39 -4 14 -21 C-7 -33 -29 -22 -35 0Z",
          "#fff2d8",
          "#673d8b",
          4,
        );
      }),
    );
}
function syrup(c, t, front) {
  mirror(c, (side) => {
    const u = pop((t - (side === 1 ? 0.06 : 0)) * 2.4);
    const x = 59 + 94 * u,
      y = 43 - 123 * sin(u * 1.58) + 27 * t + 15 * sin(t * 9 + side);
    if (!front) {
      const rope = new Path2D();
      rope.moveTo(25, 64);
      rope.quadraticCurveTo(x + 16, 65, x, y);
      shape(c, rope, null, "#8d224e", 15);
      shape(c, rope, null, "#ff5188", 9);
      shape(c, rope, null, "#ffb0bc", 4);
      for (let k = 0; k < 3; k++) {
        const s = (1 + t * 1.42 - k * 0.33) % 1;
        const bx = 63 + 120 * s,
          by = 28 - 90 * sin(s * PI) + k * 9;
        oval(c, bx, by, 11 - 2 * k, 15 - 3 * k, "#fc518a", "#852454", 3, s + 1);
      }
    } else if (x > 87) {
      place(c, x, y, sin(14 * t) * 0.28, u, () => {
        shape(
          c,
          "M0 -34 C25 -36 45 -19 37 9 Q34 19 34 33 C34 47 18 47 18 32 L18 25 Q15 14 10 25 L9 48 C8 65 -10 65 -10 48 L-11 30 Q-13 18 -19 24 C-24 34 -34 34 -35 20 L-36 -2 Q-36 -32 0 -34 Z",
          "#f33c72",
          "#811a49",
        );
        shape(
          c,
          "M -28 4 Q 2 18 31 -9 Q 36 -6 30 17 Q21 7 12 15 Q3 24 4 35 Q3 43 -3 35 Q-3 9 -24 17 Z",
          "#ce1c58",
          null,
        );
        shine(c, -10, -19, 13);
        oval(c, 10, -19, 4, 4, white, null);
      });
    }
  });
}
function gale(c, t, front) {
  if (!front) {
    for (let i = 0; i < 3; i++) {
      place(c, -27 + 80 * sin(t * 5 + i), -48 + 60 * i, -0.22, 0.94, () => {
        const gust =
          "M -204 5 Q -106 -27 71 -8 C 142 0 164 -76 117 -64 C 86 -57 97 -24 115 -34 Q 98 -36 111 -49 C137 -63 139 -14 76 -22 Q -116 -41 -204 5Z";
        shape(c, gust, white, "#238aba", 3);
      });
    }
  }
  for (let i = 0; i < 6; i++) {
    if ((i % 2 === 1) !== front) continue;
    const q = (i / 6 + t * 1.11) % 1;
    const y = front ? 106 - i * 3 - 86 * Math.abs(q - 0.5) : 76 - 141 * q;
    place(
      c,
      q * 416 - 208,
      y + 17 * cos(i + 9 * t),
      -q * 8 + i,
      0.56 + 0.45 * Math.abs(q - 0.5),
      () => {
        shape(c, "M -32 3 Q -11 -38 28 0 Q 2 32 -32 3Z", "#9ee336", "#327358");
        shape(c, "M -36 9 Q -19 -1 12 0", null, "#387255", 4);
      },
    );
  }
}
function tentacles(c, t, front) {
  mirror(c, (side) => {
    const a = sin(11 * t + side * 0.65),
      u = pop(t * 2.6);
    if (!front) {
      const d = new Path2D();
      d.moveTo(22, 53);
      d.bezierCurveTo(147, 143, 218, -42 + 31 * a, 139, -50 + 22 * a);
      d.bezierCurveTo(81, -59 + 22 * a, 122, 29, 145, 0);
      shape(c, d, null, "#6a223d", 39);
      shape(c, d, null, "#f4506c", 31);
      c.save();
      c.translate(-4, -6);
      shape(c, d, null, "#ff9c96", 8);
      c.restore();
      for (let i = 0; i < 3; i++) {
        oval(
          c,
          99 + 28 * i,
          68 - 19 * i + 10 * a,
          10,
          7,
          "#fff3c7",
          "#81234c",
          3,
          -0.6,
        );
      }
    } else {
      place(
        c,
        119 + 26 * u + 13 * a,
        73 - 37 * u - 13 * a,
        -0.31 + a * 0.22,
        0.97,
        () => {
          shape(
            c,
            "M -74 25 Q -37 58 -3 16 L-6 -9 Q-33 28 -75 8Z",
            "#f64760",
            "#781e44",
          );
          oval(c, 0, 0, 30, 27, "#ff9585", "#7a2647", 5);
          oval(c, 1, 0, 18, 15, "#ac2756", "#ffefc9", 5);
          shine(c, -9, -16, 7);
        },
      );
    }
  });
}
function cloud(c, x, y, s, base = "#91dafc") {
  place(c, x, y, 0, s, () => {
    shape(
      c,
      "M-32 19 C-55 15 -53 -13 -33 -13 C-29 -33 -6 -37 7 -21 C23 -31 39 -20 36 -6 C59 -2 52 21 33 21Z",
      white,
      "#315581",
      4,
    );
    shape(
      c,
      "M-44 5 Q-32 19 -15 5 Q-3 17 9 7 Q33 19 45 4 Q47 19 28 18 L-30 17 Q-41 15 -44 5Z",
      base,
      null,
    );
  });
}
function race(c, t, front) {
  mirror(c, (side) => {
    const a = t * (11 + 27 * t) + side * 1.37;
    if (!front) {
      for (let i = 0; i < 3; i++) {
        const q = (i / 3 + 2.08 * t) % 1;
        cloud(c, 85 + 81 * q, 72 - 116 * q + 9 * sin(a + i), 0.43 + 0.57 * q);
      }
    } else {
      place(c, 95, 58, 0, 0.9, () => {
        for (let i = 0; i < 3; i++) {
          c.save();
          c.rotate(a - (i * TAU) / 3);
          const wake = new Path2D();
          wake.arc(0, 0, 51, -3.03, -1.4);
          shape(c, wake, null, "#2d538c", 13);
          shape(c, wake, null, "#d4fafa", 8);
          const spark = new Path2D();
          spark.arc(0, 0, 62, -2.85, -2);
          shape(c, spark, null, white, 6);
          shape(
            c,
            "M -13 0 L -10 -34 Q 1 -44 13 -35 L 14 0 Z",
            "#e69b58",
            ink,
            4,
          );
          shape(
            c,
            "M -6 -31 Q -8 -49 8 -49 L 37 -43 L 41 -28 Q16 -21 -6 -31Z",
            "#754883",
            ink,
            4,
          );
          shape(
            c,
            "M14 -46 L 26 -55 L 32 -44 L 41 -51 L 40 -32 L 19 -31Z",
            "#ffffda",
            ink,
            3,
          );
          c.restore();
        }
        oval(c, 0, 0, 13, 13, "#5184cf", ink, 4);
        oval(c, 0, 0, 5, 5, white, null);
      });
    }
  });
}
function spring(c, t, front) {
  mirror(c, (side) => {
    const h = 75 + 57 * Math.pow(0.5 + 0.5 * cos(t * 15 + 0.4 * side), 2);
    if (!front) {
      place(c, 111, 84, 0.19, 1, () => {
        for (let i = 0; i < 4; i++) {
          const y = (-i * h) / 4,
            d = new Path2D();
          d.moveTo(22, y);
          d.bezierCurveTo(23, y + 18, -40, y + 15, -24, y - 6);
          d.bezierCurveTo(
            -15,
            y - h / 4 - 10,
            25,
            y - h / 4 - 15,
            22,
            y - h / 4,
          );
          shape(c, d, null, ink, 16);
          shape(c, d, null, "#b779ff", 9);
          shape(c, d, null, white, 3);
        }
        oval(c, 0, -h, 32, 11, "#f4cf3b");
        oval(c, 0, -h - 4, 32, 10, lemon);
      });
    } else {
      place(c, 139, 65 - h, -0.22 + sin(13 * t + side) * 0.22, 0.97, () => {
        shape(
          c,
          "M -29 10 L 9 -43 L 7 -9 L 35 -16 L -11 42 L -3 5 Z",
          lemon,
          "#7d3872",
          5,
        );
        shape(c, "M -13 2 L 1 -21 L -3 -1 L 18 -6 L 0 15 L 7 1Z", white, null);
      });
    }
  });
}
function feast(c, t, front) {
  mirror(c, (side) => {
    const chomp = Math.pow(0.5 + 0.5 * cos(12 * t + (side * PI) / 2), 2);
    if (!front) {
      flare(c, 168, -53, 1.12 - 0.42 * chomp, side);
      flare(c, 88, -82, 0.6 + 0.5 * chomp, t);
    } else {
      place(
        c,
        134 - 51 * chomp,
        -21 + 57 * chomp,
        -0.22 + 0.26 * chomp,
        1,
        () => {
          shape(c, "M 23 26 L 38 101 Q48 114 55 99 L41 17 Z", "#caeaf5");
          oval(c, 0, 16, 49, 25, "#73aed5");
          oval(c, 0, 10, 48, 17, "#d7faff");
          shine(c, -11, 31, 14);
          shape(
            c,
            "M -39 6 C-46 -2 -36 -13 -33 -11 C-34 -57 32 -57 33 -12 C47 -11 42 11 28 11 Q9 4 11 23 C10 35 -5 34 -7 20 Q -10 7 -19 10 C-31 21 -42 19 -39 6Z",
            side < 0 ? "#ffeae0" : "#ffc6e8",
            "#752746",
            4,
          );
          shape(c, "M-31 -9 Q-21 0 -10 -7 Q2 1 17 -10", null, "#f694b3", 6);
          shine(c, -13, -25, 11);
          shape(c, "M5 -46 Q2 -70 23 -70", null, "#712e46", 5);
          oval(c, 5, -45, 14, 15, "#f52c4e", "#791f41", 3);
          shine(c, 0, -51, 5);
        },
      );
    }
  });
}
function staticOrb(c, t, front) {
  const spin = 2 * t + 6 * t * t;
  if (!front) {
    for (let i = 0; i < 2; i++) {
      const arc = new Path2D();
      for (let k = 0; k <= 36; k++) {
        const a = (k * TAU) / 36 + spin,
          mag = (k % 2 ? 1.15 : 1) + 0.05 * sin(20 * t + k);
        arc.lineTo(cos(a) * 144 * mag, sin(a) * 89 * mag);
      }
      arc.closePath();
      shape(c, arc, null, i ? lemon : "#692590", i ? 9 : 18);
    }
  } else
    mirror(c, (side) => {
      const f = sin(t * 21 + side * 0.6);
      place(c, 130 + 15 * f, 0, -0.31 * f, 1.07, () => {
        shape(
          c,
          "M -22 -59 L 2 -46 L 13 -51 L 14 -32 L 39 -23 L 25 -7 L 51 11 L 22 16 L 26 48 L 4 30 L -4 58 L -15 32 L -38 33 L -29 11 L -46 1 L -32 -21 L -44 -42 L -18 -33Z",
          "#fff9c5",
          "#683581",
          5,
        );
        oval(c, 0, -3, 27, 31, "#62298c");
        shape(
          c,
          "M 2 -28 L -16 0 L -2 -1 L-10 23 L 19 -10 L5 -8 L 15 -29Z",
          lemon,
          white,
          2,
        );
      });
    });
}
function phone(c, t, front) {
  mirror(c, (side) => {
    const ring = sin(t * 33 + side);
    if (!front) {
      for (let i = 0; i < 3; i++) {
        const d = new Path2D();
        d.arc(80, 0, 62 + 19 * i, -0.7, 0.7);
        shape(c, d, null, "#175754", 14);
        shape(c, d, null, lemon, 8);
      }
    } else {
      place(c, 119 + 4 * ring, 3 + 6 * ring, -0.17 + 0.17 * ring, 0.94, () => {
        shape(
          c,
          "M -26 -50 Q-32 -68 -16 -74 L 9 -76 Q 26 -77 28 -51 Q49 8 26 58 Q19 76 -4 72 L -23 63 Q -39 56 -27 38 L-18 22 L5 28 Q13 -4 3 -29 L-18 -24Z",
          "#7add52",
          "#274848",
          6,
        );
        shape(c, "M 19 -44 Q 35 0 19 45", null, "#dcfa76", 7);
        for (const dir of sides) {
          c.save();
          c.scale(1, dir);
          shape(
            c,
            "M -18 -35 L -12 -8 L-4 -28 L 5 -15 L 9 -38Z",
            white,
            ink,
            4,
          );
          oval(c, -12, -43, 22, 10, "#327556", ink, 3, -0.24);
          oval(c, -12, -43, 10, 5, "#163c49", null, 0, -0.24);
          c.restore();
        }
      });
    }
  });
}
function snooze(c, t, front) {
  mirror(c, (side) => {
    const rattle = sin(t * 49) * max(0.05, 1 - t * 1.15);
    if (!front) {
      for (let i = 0; i < 2; i++) {
        const d = new Path2D();
        d.arc(113, -33, 61 + i * 15, -1.1, -0.24);
        shape(c, d, null, "#733454", 13);
        shape(c, d, null, lemon, 7);
      }
    } else {
      place(
        c,
        128 + 6 * rattle,
        10 + 8 * rattle + 26 * (t - 0.5) * side,
        0.22 + 0.14 * rattle,
        1,
        () => {
          for (const dir of sides) {
            c.save();
            c.scale(dir, 1);
            shape(c, "M18 33 L 31 54 L14 49 L6 41Z", "#7f4352", ink, 4);
            shape(c, "M 14 -33 L 27 -48", null, ink, 8);
            shape(c, "M 11 -63 C30 -95 72 -53 50 -32Z", "#fa4b58", ink, 5);
            shine(c, 32, -60, 9);
            c.restore();
          }
          oval(c, 0, 0, 49, 49, "#f65759");
          oval(c, -2, -3, 41, 41, "#fff7d9");
          for (let j = 0; j < 8; j++) {
            const a = (j * PI) / 4;
            oval(c, 32 * sin(a) - 2, 32 * cos(a) - 3, 3, 3, ink, null);
          }
          shape(c, "M -17 -16 L -2 -3", null, ink, 7);
          const d = new Path2D();
          d.moveTo(-2, -3);
          d.lineTo(-2 + 25 * sin(1 - t * 12), -3 - 25 * cos(1 - t * 12));
          shape(c, d, null, "#f33c49", 5);
          oval(c, -2, -3, 6, 6, lemon, ink, 2);
        },
      );
    }
  });
}
function updraft(c, t, front) {
  mirror(c, (side) => {
    if (!front) {
      const f = (t * 1.6 + side * 0.07 + 1) % 1;
      place(c, 125, 35 - 81 * f, 0.08, 0.95, () => {
        shape(
          c,
          "M -27 12 L0 -23 L 27 12 L 27 36 L 0 3 L-27 36Z",
          sky,
          "#126698",
          4,
        );
        shape(
          c,
          "M -27 48 L0 16 L 27 48 L 27 74 L 0 42 L-27 74Z",
          white,
          "#126698",
          4,
        );
      });
      for (let i = 0; i < 3; i++) {
        const u = (t + i / 3) % 1;
        cloud(c, 125 + 51 * u, -68 + 137 * u, 0.4 + 0.41 * u);
      }
    } else {
      for (let i = 0; i < 2; i++) {
        const q = (t * 1.57 + i * 0.5) % 1;
        cloud(c, 59 + 90 * q, 75 - 18 * sin(PI * q), 0.45 + 0.66 * sin(PI * q));
      }
    }
  });
}
function fists(c, t, front) {
  mirror(c, (side) => {
    const p = 0.5 + 0.5 * cos(t * 11 + side * 0.68);
    const x = 129 + 20 * p,
      y = 6 - 49 * p;
    if (!front) {
      const curl = new Path2D();
      curl.moveTo(19, 43);
      curl.bezierCurveTo(54, 100, 150, 106, x, y);
      shape(c, curl, null, "#542338", 42);
      shape(c, curl, null, "#f04542", 34);
      c.save();
      c.translate(-6, -6);
      shape(c, curl, null, "#ff9180", 6);
      c.restore();
      for (let i = 0; i < 3; i++) {
        oval(
          c,
          78 + 26 * i + p * i * 5,
          84 - 5 * i * i,
          10,
          7,
          "#ffebb5",
          "#88334a",
          3,
          -i * 0.4,
        );
      }
    } else {
      place(c, x, y, 0.22 + 0.5 * p, 1.03 + 0.11 * p, () => {
        shape(
          c,
          "M -36 -25 Q -29 -47 -13 -39 Q -2 -53 12 -40 Q29 -48 34 -29 Q54 -22 39 0 L31 32 L-28 34 L -43 3 Q -51 -20 -36 -25Z",
          "#ff4d46",
          "#592132",
          5,
        );
        shape(
          c,
          "M -14 -35 L-11 -18 M11 -35 L10 -18 M31 -27 L27 -12",
          null,
          "#8b2838",
          4,
        );
        shape(
          c,
          "M-40 -8 C-30 -21 -2 -12 3 1 C 7 16 -8 22 -15 16 L -27 11",
          "#fd6d62",
          "#75273d",
          5,
        );
        shine(c, 1, -31, 10);
        shape(c, "M -24 32 Q-3 26 29 30", null, "#8d263d", 7);
      });
    }
  });
}
const motions = [
  taro,
  syrup,
  gale,
  tentacles,
  race,
  spring,
  feast,
  staticOrb,
  phone,
  snooze,
  updraft,
  fists,
  ...roleFlourishes,
];
export function flourish(c, n, t, layer) {
  const fn = motions[n];
  if (!fn) return;
  c.save();
  const front = layer === "front";
  t = clamp(t);
  c.lineJoin = "round";
  c.lineCap = "round";
  const enter = pop((t - (front ? 0.045 : 0)) / 0.28);
  c.globalAlpha *= clamp(t * 12) * clamp((1 - t) * 9);
  const size = 0.74 + 0.24 * enter - 0.065 * clamp((t - 0.81) * 5);
  c.scale(size, size);
  fn(c, t, front);
  c.restore();
}
