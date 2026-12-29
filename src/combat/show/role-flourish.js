// Reuse the signature silhouettes at a smaller scale in the live fight.
import {
  ink,
  white,
  lemon,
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
const { sin, cos, PI } = Math;
const red = "#fb5466",
  violet = "#463265",
  gold = "#ffb32f",
  mint = "#52f4a0";

export function bell(c, swing) {
  oval(c, 0, -38, 9, 10, gold);
  oval(c, swing * 13, 30, 12, 12, "#ed5244");
  shape(
    c,
    "M-42 27 C-42 15 -31 22 -30 -5 C-28 -49 28 -49 30 -5 C31 22 42 15 42 27 Q40 37 -2 37 Q-38 37 -42 27Z",
    gold,
  );
  shape(
    c,
    "M-26 8 Q-28 -31 1 -34 Q22 -33 17 -18 Q11 2 -12 17 H-28Z",
    lemon,
    null,
  );
  shape(c, "M-34 15 Q0 23 34 15 L39 25 Q-3 34 -39 26 Z", "#e27926", null);
  shape(c, "M-32 16 Q0 22 32 16", null, ink, 3);
  shape(c, "M-29 23 Q-4 28 20 24", null, lemon, 4);
  shine(c, -13, -22, 10);
}
export function heart(c) {
  shape(
    c,
    "M0 -15 C13 -36 46 -17 22 6 L0 26 L-22 6 C-46 -17 -13 -36 0 -15Z",
    red,
    "#81304a",
  );
  shine(c, -15, -12, 7);
}
export function paw(c, dark = true) {
  const skin = dark ? "#413550" : "#ff9d39",
    pad = dark ? "#ff839b" : "#ffe6b7";
  shape(
    c,
    "M-39 18 Q-44 0 -34 -16 C-53 -46 -24 -57 -15 -42 C-7 -70 22 -54 16 -41 C33 -57 51 -34 35 -15 Q44 3 38 20 Q29 40 -1 39 Q-32 36 -39 18",
    skin,
    "#342246",
    5,
  );
  for (let j = -1; j <= 1; j++)
    oval(c, 24 * j, -27 + Math.abs(j) * 9, 9, 12, pad, null, 0, j * 0.32);
  shape(
    c,
    "M-24 18 C-28 7 -17 7 -14 -2 Q-5 -16 10 -6 C17 2 30 8 23 18 Q18 26 6 21 Q0 19 -10 23 Q-22 27 -24 18",
    pad,
    null,
  );
  shine(c, -7, 0, 5);
}
export function storm(c, age) {
  shape(
    c,
    "M-32 13 C-65 8 -54 -24 -30 -18 C-22 -47 11 -44 19 -26 C39 -34 51 -19 45 -7 C62 3 45 18 30 15 Q20 26 7 17 Q-1 26 -16 15 Q-25 19 -32 13Z",
    "#736595",
    ink,
    5,
  );
  shape(
    c,
    "M-47 -1 Q-32 6 -22 -4 Q-10 7 7 0 Q26 10 45 -6 Q51 14 31 12 Q20 21 8 13 Q-1 23 -15 11 Q-25 16 -34 10Z",
    violet,
    null,
  );
  shine(c, -13, -28, 11);
  for (const s of sides) {
    oval(c, 13 * s, -9, 3.5, 7, white, null, 0, s * 0.2);
    shape(c, s === 1 ? "M5 -14 L19 -19" : "M-5 -14 L-19 -19", null, ink, 4);
  }
  place(c, 0, 24, -0.1 + 0.1 * sin(32 * age), 1 + 0.14 * cos(31 * age), () => {
    shape(
      c,
      "M-5 -18 L20 -18 L8 1 L22 1 L-13 34 L-6 11 L-22 11Z",
      lemon,
      "#57304e",
      4,
    );
    shape(c, "M-2 -12 L7 -12 L-10 5Z", white, null);
  });
}

function rent(c, t, front) {
  if (!front) {
    mirror(c, () => {
      for (let i = 0; i < 3; i++) {
        const phase = (i / 3 + t * 2.7) % 1;
        const a = new Path2D();
        a.arc(86, 4, 49 + 74 * phase, -0.61, 0.62);
        c.save();
        c.globalAlpha *= 1 - phase * 0.92;
        shape(c, a, null, "#972a40", 15 - 7 * phase);
        shape(c, a, null, lemon, 9 - 4 * phase);
        c.restore();
      }
    });
    return;
  }
  const f = sin(t * 36);
  place(c, 131, -17 + 8 * f, 0.23 + f * 0.28, 1.15, () => bell(c, f));
  place(c, -136, 7 - 6 * cos(t * 15), -0.19 - 0.08 * f, 1, () => {
    shape(c, "M-7 33 V86 H7 V33Z", "#b37142");
    shape(c, "M-43 -13 L-43 36 L44 36 V-13Z", white, ink, 5);
    shape(c, "M-54 -12 L0 -51 L54 -12 L45 -2 L0 -32 L-45 -2Z", red);
    c.font = "1000 26px 'Microsoft YaHei',sans-serif";
    c.textBaseline = "middle";
    c.textAlign = "center";
    c.fillStyle = "#b62e3d";
    c.fillText("招租", 0, 12);
  });
  flare(c, 174, -60, 0.72 + 0.21 * f, t);
}
function battery(c, t, front) {
  if (!front) {
    mirror(c, (s) => {
      const wire = new Path2D();
      wire.moveTo(12, 46);
      wire.bezierCurveTo(72, 91, 168, 98, 137, -4 + 8 * sin(11 * t + s));
      shape(c, wire, null, "#243650", 16);
      shape(c, wire, null, white, 9);
    });
    return;
  }
  const f = sin(t * 13);
  place(c, -138, -6 + f * 7, -0.18, 1.02, () => {
    shape(c, "M-10 -42 V-54 H10 V-42", white);
    shape(
      c,
      "M-30 -36 Q-30 -45 -21 -45 H21 Q30 -45 30 -36 V37 Q30 46 21 46 H-21 Q-30 46 -30 37Z",
      white,
    );
    shape(c, "M-24 -38 H24 V39 H-24Z", "#1a4956", null);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = t > 0.1 + i * 0.13 ? mint : "#396173";
      c.fillRect(-19, 20 - i * 18, 38, 14);
    }
    shape(c, "M-5 -22 L15 -22 L5 -3 H18 L-10 26 L-5 8 H-18Z", lemon, ink, 3);
  });
  place(c, 135, -10 - f * 5, 0.22, 0.96, () => {
    shape(c, "M-16 -8 V-51 H-4 V-8 M7 -8 V-51 H19 V-8", lemon);
    shape(
      c,
      "M-31 -21 H31 V4 Q28 25 10 28 V46 H-11 V28 Q-31 23 -31 4Z",
      "#aa7cfa",
      ink,
      5,
    );
    shape(c, "M-25 -14 H25", null, white, 5);
    place(c, 0, 5, 0, 0.49, () => heart(c));
  });
  for (let i = 0; i < 3; i++) {
    const q = (t * 1.37 + i / 3) % 1;
    place(
      c,
      107 + 35 * cos(6 * q),
      -48 - 52 * q,
      0.18 * sin(13 * t + i),
      0.58 * sin(q * PI),
      () => heart(c),
    );
  }
}
function hug(c, t, front) {
  const a = sin(t * PI * 0.83),
    v = 1 - pop(t * 2.1);
  mirror(c, (s) => {
    const x = 170 - 60 * a * a + v * 30,
      y = 27 + 12 * cos(11 * t + s);
    if (!front) {
      const arm = new Path2D();
      arm.moveTo(28, 52);
      arm.bezierCurveTo(118, 108, 194, 87, x, y);
      shape(c, arm, null, ink, 38);
      shape(c, arm, null, "#594766", 31);
      for (let i = 0; i < 3; i++)
        oval(c, 73 + 23 * i, 74 + 4 * sin(i + 3 * t), 7, 6, "#ff95ac", ink, 2);
      return;
    }
    place(c, x, y, -0.52 * a, 0.98 + 0.16 * a, () => paw(c));
    const b = sin(t * 14 + s);
    place(c, 132 + 10 * b, -52 - 10 * b, 0.2 + b * 0.2, 0.76 + b * 0.18, () =>
      heart(c),
    );
    flare(c, 171, -9, 0.55, t);
  });
}
function booster(c, t, front) {
  mirror(c, (s) => {
    if (!front) {
      for (let i = 0; i < 3; i++) {
        const r = (t * 1.8 + i / 3) % 1;
        place(c, 71 + r * 107, 73 - 124 * r, -0.16, 0.85 + r * 0.29, () => {
          shape(
            c,
            "M-18 25 L5 -2 L-18 -27 H2 L27 -2 L2 25Z",
            lemon,
            "#493588",
            4,
          );
        });
      }
    } else {
      const f = sin(15 * t + s * 1.6);
      place(c, 133 + 7 * f, -12 + f * 17, -0.14 + 0.17 * f, 1.1, () =>
        storm(c, t + s),
      );
      flare(c, 159, 49 - 10 * f, 0.75 - 0.13 * f, t + s);
    }
  });
}
function can(c, t, front) {
  const u = pop((t - 0.47) * 2.7);
  if (!front) {
    mirror(c, () => {
      for (let i = 0; i < 3; i++) {
        const a = new Path2D();
        a.ellipse(
          122,
          3,
          74,
          69,
          0.22,
          t * 12 + i * 2.095,
          t * 12 + i * 2.095 + 1,
        );
        shape(c, a, null, "#693168", 13);
        shape(c, a, null, "#ffe3a4", 7);
      }
    });
    return;
  }
  // At full tension the lid spins off and the little fish escapes.
  place(c, -129, 12 + 6 * sin(29 * t), -0.22 + u * 0.53, 0.98, () => {
    shape(c, "M-39 -27 V30 C-39 48 39 48 39 30 V-27Z", "#9fdfff");
    shape(c, "M-38 -19 Q0 -7 38 -19 V25 Q0 43 -38 25Z", "#fc6344", ink, 3);
    shape(
      c,
      "M-25 -2 L-12 3 C-1 -9 19 -8 24 8 C17 21 -2 24 -12 13 L-25 22Z",
      lemon,
      ink,
      3,
    );
    oval(c, 13, 5, 3, 3, ink, null);
    oval(c, 0, -29, 39, 11, "#6f6389", ink, 4);
    if (u > 0.05) {
      place(c, 0, -30 - 31 * u, sin(u * 8) * 0.51, u, () => {
        shape(
          c,
          "M-18 21 C-32 -20 -1 -31 16 -13 C28 8 20 20 4 21Z",
          "#66e9da",
          ink,
          3,
        );
        oval(c, 4, -11, 9, 11, white);
        oval(c, 7, -11, 3, 4, ink, null);
        shape(c, "M12 -1 L26 0 L16 8", gold, ink, 3);
      });
    }
    place(c, 53 * u, -33 - 31 * u, -u * 6, 0.99, () => {
      oval(c, 0, 0, 41, 14, "#9bd0e7");
      oval(c, 0, -5, 41, 13, "#ddf9ff", ink, 3);
      oval(c, -5, -9, 14, 7, null, ink, 4);
    });
  });
  place(c, 134, 2, t * 11 + 0.3, 1.16, () => {
    shape(c, "M-13 -8 L-10 62 Q0 71 10 62 L13 -8Z", "#f8ba48");
    shape(
      c,
      "M-31 -50 L-10 -27 L12 -32 L15 -57 C45 -44 42 -5 17 5 Q0 15 -20 7 Q-45 -15 -31 -50Z",
      "#bce7fa",
      ink,
      5,
    );
    oval(c, 0, 50, 5, 5, white, ink, 3);
    shape(c, "M29 -33 Q35 -19 23 -9", null, white, 6);
  });
  flare(c, 174, -47, 0.88, t);
}
function pounce(c, t, front) {
  mirror(c, (s) => {
    if (!front) {
      for (let i = 0; i < 4; i++) {
        const u = (i / 4 + t * 2.3) % 1;
        place(
          c,
          68 + u * 137,
          16 + 51 * cos(i * 1.41) - 12 * u,
          0.12 * sin(i),
          0.43 + 0.27 * u,
          () => {
            shape(
              c,
              "M-31 -19 H22 L50 2 L22 22 H-31 L-8 1Z",
              i % 2 ? white : lemon,
              "#b15730",
            );
          },
        );
      }
    } else {
      const a = sin(24 * t + s * 1.68);
      place(
        c,
        138 + 17 * a,
        1 + 27 * a,
        0.38 + 0.3 * a,
        0.78 + 0.31 * pop((t - 0.46) * 3),
        () => paw(c, false),
      );
      for (let j = 0; j < 3; j++) {
        const u = clamp(t * 2 - 0.6);
        place(c, 100 + j * 20, 74 - j * 5, -0.2, u, () => {
          shape(c, "M-6 0 L25 -51 L6 3Z", white, "#a75d23", 2);
        });
      }
    }
  });
}
export const roleFlourishes = [rent, battery, hug, booster, can, pounce];
