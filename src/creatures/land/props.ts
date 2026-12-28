import { type V, cos, sin, mirror, turn } from "../../model/mesh";
import {
  type Kit,
  white,
  gold,
  candy,
  candyDark,
  charcoal,
  lemon,
  cream,
  blush,
  jam,
} from "./kit";

export function camera(g: Kit, c: number) {
  g.box(0, 0, 0, 0.211, 0.227, 0.031, c);
  for (let i = -1; i <= 1; i++) {
    const x = i > 0 ? -0.091 : 0.091,
      y = i < 0 ? -0.096 : 0.096;
    g.oval(x, y, -0.034, 0.082, charcoal, 0, 2);
    g.oval(x, y, -0.101, 0.032, 0x847af0, 0, 1);
    g.dot(x + 0.028, y + 0.018, -0.108, 0.014);
  }
  g.oval(-0.091, -0.091, -0.043, 0.043, white);
}
export function dial(g: Kit, col: number, hands = true) {
  g.oval(0, 0, 0, [1.032, 1.032, 0.313], col, 0, g.enamel);
  g.ring([0, 0, 0.213], 0.914, 0.096, col);
  g.oval(0, 0, 0.216, [0.89, 0.89, 0.104], white, 0, 0, 0.59);
  for (let i = 0; i < 12; i++) {
    const a = (i * turn) / 12;
    g.box(
      0.721 * sin(a),
      0.721 * cos(a),
      0.311,
      0.032,
      i % 3 ? 0.08 : 0.113,
      0.018,
      charcoal,
      1,
      -a,
    );
  }
  if (hands) {
    g.tube(
      charcoal,
      [
        [0, 0, 0.345, 0.048],
        [-0.421, 0.333, 0.345, 0.043],
        [-0.5, 0.383, 0.345, 0],
      ],
      1,
    );
    g.tube(
      g.star === 5 ? gold : jam,
      [
        [0, 0, 0.346, 0.036],
        [0.329, 0.447, 0.346, 0.041],
        [0.411, 0.544, 0.346, 0],
      ],
      1,
    );
  }
  g.oval(0, 0, 0.366, 0.112, gold, 0, 2);
}
export function bell(g: Kit, col = gold) {
  g.oval(0, 0.019, 0, [0.248, 0.175, 0.196], col, 0, 2);
  g.oval(0, 0.174, 0, [0.068, 0.058, 0.071], col, 0, 2);
  g.oval(0, -0.059, 0, [0.283, 0.066, 0.22], col, 0, 2);
  g.oval(0, -0.092, 0, [0.242, 0.053, 0.182], charcoal);
  g.oval(0, -0.137, 0, 0.073, gold, 0, 2);
}
export function canopy(g: Kit, n: number, c: number, b: number, dots = false) {
  for (let i = 0; i < n; i++) {
    const pt = (u: number, v: number): V => {
      const a = (turn * (i + u)) / n,
        r = (0.93 + 0.07 * cos(turn * u)) * sin(v * 1.32);
      return [
        sin(a) * r,
        0.657 * (cos(v * 1.32) - 0.249) - 0.105 * cos(turn * u) * v ** 3,
        r * cos(a),
      ];
    };
    g.surface(g.draft ? 4 : 9, g.draft ? 4 : 9, pt, i % 2 ? c : b, 0, true);
    g.tube(
      g.star >= 4 ? gold : charcoal,
      Array.from({ length: 6 }, (_, j) => [...pt(0, j / 5), 0.012]),
      1,
    );
    g.oval(...pt(0, 1), 0.042, gold, 0, 2);
    if (dots) {
      const [x, y, z] = pt(0.5, 0.617);
      g.oval(
        x * 1.039,
        y + 0.019,
        z * 1.039,
        [0.098, 0.054, 0.098],
        white,
        0,
        1,
      );
    }
  }
  g.oval(0, 0.526, 0, 0.072, gold, 0, 2);
}
// Bevel the lightning prism. The ridge is visible even edge-on.
export function bolt(g: Kit, length: number, width: number, c = lemon) {
  const outline = [
    [0, 0],
    [-0.62, 0.56],
    [-0.126, 0.479],
    [-0.417, 1],
    [0.626, 0.339],
    [0.176, 0.462],
    [0.334, 0.03],
  ];
  const half = 0.079 * width;
  for (const [a, b, d] of [
    [0, 1, 2],
    [0, 2, 5],
    [0, 5, 6],
    [2, 3, 5],
    [3, 4, 5],
  ]) {
    const p = outline[a],
      q = outline[b],
      r = outline[d];
    mirror((sign) =>
      g.surface(
        1,
        1,
        (u, v) => [
          width * ((1 - v) * (p[0] * (1 - u) + q[0] * u) + v * r[0]),
          length * ((1 - v) * (p[1] * (1 - u) + q[1] * u) + v * r[1]),
          sign * half,
        ],
        c,
        4,
      ),
    );
  }
  const path = outline.concat([outline[0]]);
  for (let i = 0; i < 7; i++) {
    const [[a, b], [d, e]] = [path[i], path[i + 1]];
    g.surface(
      1,
      1,
      (u, v) => [
        (a * (1 - u) + u * d) * width,
        (b * (1 - u) + u * e) * length,
        (2 * v - 1) * half,
      ],
      0xe67819,
    );
    g.tube(
      0xef8b17,
      [
        [a * width, b * length, half, 0.011],
        [d * width, e * length, half, 0.011],
      ],
      1,
    );
  }
}
// Lattice lines are on the cone, so both sides retain the diamond pattern.
export function waffle(g: Kit, height: number, radius: number) {
  const p = (a: number, t: number, d = 0): V => {
    const r = (0.077 + 0.923 * t) * radius + d;
    return [r * sin(a), t * height, r * cos(a)];
  };
  g.surface(24, 6, (u, v) => p(u * turn, v), 0xd17838);
  if (!g.draft)
    for (let i = 0; i < 11; i++)
      mirror((s) => {
        g.tube(
          0xffbe65,
          Array.from({ length: 9 }, (_, j) => [
            ...p((i * turn) / 11 + s * j * 0.239, j / 8, 0.001),
            0.008 + j * 0.001,
          ]),
          1,
        );
      });
  g.ring([0, height, 0], radius, 0.042, 0xffce68, [0.0001, 1, 0]);
}
export function syrup(g: Kit, r: number, h: number, col: number) {
  g.surface(
    g.draft ? 32 : 84,
    10,
    (u, v) => {
      const a = u * turn,
        l = 0.18 + 1.197 * v;
      const rad = r * sin(l) * (0.991 + 0.02 * cos(a * 5));
      const drip = h * 0.472 * v ** 6 * Math.max(0.05, cos(a * 7)) ** 4;
      return [sin(a) * rad, h * cos(l) - drip, cos(a) * rad];
    },
    col,
    2,
    true,
  );
  for (let i = 0; i < 7; i++) {
    const a = (i * turn) / 7,
      d = r * (0.962 + 0.021 * cos(5 * a));
    g.oval(
      sin(a) * d,
      -0.083 * h,
      cos(a) * d,
      [r * 0.081, h * 0.262, r * 0.081],
      col,
      0,
      2,
    );
  }
}
export function cherry(g: Kit) {
  g.oval(0, 0, 0, 0.146, jam, 0, 2);
  g.pen(
    0x5b3624,
    0.019,
    [0, 0.106, 0],
    [0.051, 0.235, 0],
    [0.182, 0.311, -0.03],
  );
  g.dot(-0.063, 0.062, 0.113, 0.028, white);
}
export function dippedCone(g: Kit) {
  g.oval(0, 0.151, 0, [0.699, 0.456, 0.698], cream);
  syrup(g, 0.706, 0.481, g.main);
  g.oval(0, 0.303, 0, [0.596, 0.413, 0.579], g.main);
  g.tube(white, [
    [0.562, 0.278, 0.021, 0.058],
    [0.275, 0.333, 0.491, 0.111],
    [-0.287, 0.361, 0.417, 0.119],
    [-0.418, 0.484, -0.006, 0.114],
    [-0.149, 0.544, -0.243, 0.119],
    [0.254, 0.627, 0, 0.144],
    [0.141, 0.746, 0.144, 0.101],
    [-0.054, 0.91, 0, 0],
  ]);
}
export function pawIcon(g: Kit, col = white) {
  g.oval(0, -0.053, 0, [0.122, 0.089, 0.032], col, 0, 1);
  for (const i of [-1, 0, 1])
    g.oval(
      0.095 * i,
      0.081 - 0.031 * Math.abs(i),
      0,
      [0.036, 0.051, 0.024],
      col,
      -i * 0.22,
      1,
    );
}
export function shell(g: Kit, col = candy, seam = candyDark) {
  g.oval(0, 0, 0, [0.911, 0.964, 0.936], col);
  for (let i = 0; i < 7; i++) {
    const a = (i * turn) / 7;
    g.oval(
      0.231 * cos(3 * a),
      0.939 * sin(a),
      0.902 * cos(a),
      [0.09, 0.086, 0.093],
      white,
      0,
      1,
    );
  }
  mirror((s) => {
    const point = (t: number): V => {
      const a = t * turn * 1.73 + 0.718,
        r = 0.129 + 0.611 * t;
      return [s * 0.898 * Math.sqrt(1 - r * r), sin(a) * r, cos(a) * r];
    };
    const band = Array.from({ length: 23 }, (_, j) => point(j / 22));
    g.tube(
      seam,
      band.map((p, j) => [...p, 0.069 + j * 0.0049]),
    );
    g.tube(
      col,
      band.map(([x, y, z], j) => [
        x + s * 0.038,
        y + 0.019,
        z,
        0.059 + j * 0.0044,
      ]),
    );
    if (!g.draft)
      for (let i = 6; i < 22; i += 3) {
        const [x, y, z] = band[i];
        g.oval(
          x + s * (0.093 + i * 0.0044),
          y + 0.034,
          z,
          [0.026, 0.081, 0.047],
          white,
          0.26,
          1,
        );
      }
  });
  for (let i = 0; i < 9; i++) {
    const a = (i * turn) / 9;
    g.tube(
      seam,
      Array.from({ length: 7 }, (_, j) => {
        const x = (j - 3) * 0.197,
          r = 0.947 * Math.sqrt(1 - x * x);
        return [x, r * cos(a + 0.13 * x), r * sin(a + 0.13 * x), 0.017];
      }),
      1,
    );
  }
}
export function drops(g: Kit, n: number, r: number, c = 0x50aafe) {
  for (let i = 0; i < n; i++) {
    const x = r * sin((turn * i) / n),
      z = r * cos((turn * i) / n),
      y = 0.109 * sin(17 * i);
    g.oval(x, y, z, [0.044, 0.057, 0.043], c, 0, 2);
    g.tube(
      c,
      [
        [x, y, z, 0.044],
        [x, y + 0.129, z, 0.001],
      ],
      1,
    );
  }
}
export function ear(g: Kit, c = white, lining = blush) {
  g.oval(0, 0.394, 0, [0.184, 0.517, 0.128], c);
  g.oval(0, 0.429, 0.081, [0.114, 0.391, 0.064], lining, 0, 1);
}
