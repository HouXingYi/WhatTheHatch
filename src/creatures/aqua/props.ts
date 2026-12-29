import {
  type Studio,
  type V,
  type Knot,
  mirror,
  cos,
  sin,
  turn,
  ink,
  cream,
  snow,
  sky,
  chocolate,
  gold,
  amber,
  strawberry,
} from "./studio";

export function parasol(
  a: Studio,
  x: number,
  y: number,
  z: number,
  r: number,
  c: number,
  lining = snow,
) {
  const { g, star, trim } = a;
  const end = (u: number, v: number): V => {
    const step = 8 * u,
      theta = u * turn,
      scallop = Math.cos(step * turn);
    const d = r * sin(v * 1.32) * (1 + 0.029 * (1 - scallop));
    return [
      x + d * sin(theta),
      y + r * (0.55 * cos(v * 1.32) - 0.15 - 0.061 * scallop * v ** 4),
      z + d * cos(theta),
    ];
  };
  for (let i = 0; i < 8; i++) {
    g.surface(
      g.draft ? 4 : 9,
      g.draft ? 4 : 10,
      (u, v) => end((i + u) / 8, v),
      i % 2 ? c : lining,
      i % 2 ? a.enamel : 0,
      true,
    );
    const bead = end(i / 8, 1);
    g.oval(...bead, r * 0.039, trim, 0, 2);
    const rib = Array.from(
      { length: 5 },
      (_, j): Knot => [...end(i / 8, 0.24 * j + 0.025), r * 0.013],
    );
    g.tube(star >= 4 ? trim : ink, rib, 1);
    if (star >= 3 && !g.draft) {
      const edge = Array.from(
        { length: 6 },
        (_, j): Knot => [...end((i + j / 5) / 8, 0.913), r * 0.016],
      );
      g.tube(trim, edge, 2);
    }
  }
  g.oval(x, y + 0.399 * r, z, 0.057 * r, trim, 0, 2);
}
export function dial(
  a: Studio,
  x: number,
  y: number,
  z: number,
  r: number,
  bells = true,
  side = 0,
) {
  const { g, trim, shade } = a;
  const point = (h: number, b: number, d: number): V => [
    x + (side ? side * d : h) * r,
    y + b * r,
    z + (side ? -side * h : d) * r,
  ];
  const disk = (d: number, sz: number, c: number) =>
    g.oval(
      ...point(0, 0, d),
      side ? [0.098 * r, sz * r, sz * r] : [sz * r, sz * r, 0.098 * r],
      c,
    );
  disk(0, 1, shade);
  disk(0.074, 0.912, snow);
  g.ring(
    point(0, 0, 0.139),
    0.861 * r,
    0.041 * r,
    trim,
    side ? [side, 0, 0] : [0, 0, 1],
  );
  for (let j = 0; j < 12; j++) {
    const ang = (j * turn) / 12;
    const tick = (d: number) => point(d * sin(ang), d * cos(ang), 0.162);
    g.tube(
      ink,
      [
        [...tick(j % 3 ? 0.707 : 0.612), 0.022 * r],
        [...tick(0.801), 0.033 * r],
      ],
      1,
    );
  }
  g.tube(ink, [
    [...point(-0.423, 0.345, 0.182), 0.047 * r],
    [...point(0, 0, 0.185), 0.061 * r],
    [...point(0.468, 0.478, 0.181), 0.032 * r],
  ]);
  if (a.slot !== 9)
    g.tube(
      strawberry,
      [
        [...point(0, 0, 0.192), 0.026 * r],
        [...point(0.036, -0.68, 0.188), 0.017 * r],
      ],
      1,
    );
  g.oval(...point(0, 0, 0.191), r * 0.106, trim, 0, 2);
  if (bells)
    mirror((s) =>
      bell(a, x + s * 0.72 * r, y + 0.895 * r, z, 0.291 * r, s * 0.456),
    );
}
export function bell(
  a: Studio,
  x: number,
  y: number,
  z: number,
  r: number,
  tilt: number,
) {
  const { g, trim } = a;
  const dx = sin(tilt),
    dy = cos(tilt);
  g.oval(x, y, z, [r * 1.12, r, r], trim, -tilt, 2);
  g.oval(
    x - 0.46 * r * dx,
    y - 0.46 * r * dy,
    z,
    [r * 1.18, 0.151 * r, r * 1.06],
    ink,
    -tilt,
  );
  g.oval(x + 0.981 * r * dx, y + 0.981 * r * dy, z, 0.24 * r, trim, 0, 2);
}
export function cone(
  a: Studio,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  tip = 0.05,
) {
  const { g } = a;
  const pt = (u: number, v: number): V => {
    const radius = r * (1 - (1 - tip) * v);
    return [x + sin(u * turn) * radius, y + v * h, z + cos(u * turn) * radius];
  };
  g.surface(g.draft ? 16 : 28, 5, pt, 0xe78826, 0, h < 0);
  for (let i = 0; i < (g.draft ? 6 : 10); i++)
    for (const sign of [-1, 1]) {
      const edge = Array.from(
        { length: 6 },
        (_, j): Knot => [
          ...pt(i / (g.draft ? 6 : 10) + (sign * 0.25 * j) / 5, j / 5),
          r * 0.025 * (1 - (0.48 * j) / 5),
        ],
      );
      g.tube(0xffca68, edge, 1);
    }
  g.ring([x, y, z], r, r * 0.054, amber, [0.0001, 1, 0]);
}
export function wafer(
  a: Studio,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const { g } = a;
  g.oval(0, y, z, [w, h, d], 0xec9631, 0, 0, 0.37);
  for (let i = -3; i <= 3; i++)
    for (const side of [-1, 1]) {
      const f = (u: number): Knot => [
        w * 0.96 * (i / 4 + u),
        y + side * h,
        z + u * d * 0.97,
        w * 0.024,
      ];
      g.tube(
        0xffd984,
        [f(Math.max(-0.874, -0.9 - i / 4)), f(Math.min(0.874, 0.9 - i / 4))],
        1,
      );
    }
}
export function cherry(a: Studio, x: number, y: number, z: number, r: number) {
  const { g } = a;
  g.oval(x, y, z, [r, r * 0.909, r], 0xff173f, 0, 2);
  g.tube(
    chocolate,
    [
      [x, y + r * 0.691, z, 0.117 * r],
      [x + r * 0.35, y + r * 1.433, z, 0.099 * r],
      [x + r * 0.931, y + r * 1.714, z, 0.042 * r],
    ],
    1,
  );
  g.oval(x - r * 0.29, y + r * 0.258, z + r * 0.91, 0.189 * r, snow, 0, 4);
}
export function scoop(
  a: Studio,
  x: number,
  y: number,
  z: number,
  r: number,
  c: number,
  drip = true,
) {
  const { g } = a;
  g.oval(x, y, z, r, c);
  for (let i = 0; i < 8; i++) {
    const v = (i * turn) / 8;
    const sx = x + r * 0.862 * sin(v),
      sz = z + r * 0.862 * cos(v);
    g.oval(sx, y - r * 0.36, sz, r * 0.287, c);
    if (drip && i % 3 === 0) {
      const sy = y - r * (0.932 + 0.214 * sin(i * 4));
      g.tube(c, [
        [sx, y - r * 0.41, sz, r * 0.17],
        [sx, sy + 0.169 * r, sz, r * 0.067],
        [sx, sy, sz, r * 0.093],
      ]);
      g.oval(sx, sy, sz, 0.108 * r, c);
    }
    if (!g.draft)
      g.oval(
        x + r * 0.675 * sin(v),
        y + r * 0.719,
        z + r * 0.677 * cos(v),
        r * 0.076,
        i % 2 ? strawberry : gold,
        0,
        1,
      );
  }
}
export function drop(
  a: Studio,
  x: number,
  y: number,
  z: number,
  r: number,
  color = sky,
) {
  const { g } = a;
  g.oval(x, y, z, [r, r * 1.13, r], color, 0, 2);
  g.tube(
    color,
    [
      [x, y, z, r * 0.939],
      [x, y + 1.14 * r, z, r * 0.498],
      [x, y + 2.184 * r, z, 0.0001],
    ],
    2,
  );
  if (!g.draft)
    g.oval(x - 0.289 * r, y + 0.375 * r, z + 0.861 * r, r * 0.204, snow, 0, 4);
}
export function spout(
  a: Studio,
  x: number,
  y: number,
  z: number,
  r: number,
  c = sky,
) {
  const { g } = a;
  mirror((s) => {
    for (let i = 0; i < 2; i++) {
      const reach = r * (0.529 + 0.379 * i),
        h = r * (1.24 - i * 0.296);
      g.tube(
        c,
        [
          [x, y, z, 0.091 * r],
          [x + s * reach * 0.24, y + h * 0.65, z, 0.071 * r],
          [x + s * reach * 0.81, y + h * 0.876, z - 0.133 * r, 0.074 * r],
          [x + s * reach, y + h * 0.817, z - 0.24 * r, 0.131 * r],
          [x + s * reach * 1.031, y + h * 0.69, z - 0.266 * r, 0],
        ],
        2,
      );
      drop(
        a,
        x + s * reach * 1.212,
        y + h * 0.558,
        z - 0.207 * r,
        0.071 * r,
        c,
      );
    }
  });
}
export function bolt(
  a: Studio,
  x: number,
  y: number,
  z: number,
  r: number,
  color = gold,
  side = 0,
) {
  // Linked taper strips give a sharp-edged lightning silhouette even at sprite scale.
  const steps = [
    [
      [-0.416, 0.002],
      [-0.177, 0.211],
      [-0.054, 0.398],
      [0.269, 0.591],
    ],
    [
      [-0.325, 0.431],
      [-0.239, 0.58],
      [0.157, 0.404],
      [0.269, 0.59],
    ],
    [
      [-0.325, 0.431],
      [-0.006, 0.522],
      [0.126, 0.842],
      [0.421, 1],
    ],
  ];
  for (const [a0, b0, a1, b1] of steps) {
    a.g.surface(
      8,
      4,
      (u, v) => {
        const q = (1 + sin(u * turn)) * 0.5;
        const merge = (i: number) =>
          ((a0[i] + (b0[i] - a0[i]) * q) * (1 - v) +
            (a1[i] + (b1[i] - a1[i]) * q) * v) *
          r;
        const d = merge(0),
          h = merge(1),
          b = cos(turn * u) * 0.039 * r;
        return [x + (side ? side * b : d), y + h, z + (side ? -side * d : b)];
      },
      color,
      4,
    );
  }
}
export function screen(a: Studio, x: number, y: number, z: number, r: number) {
  const { g } = a;
  const row = (zz: number, w: number, c: number) =>
    g.oval(x, y, z + zz * r, [w * r, w * 1.173 * r, 0.131 * r], c, 0, 0, 0.323);
  row(0, 1, ink);
  row(0.042, 0.91, 0x575acb);
  const tiles = [0xfe426c, 0x5cb7ff, 0xff9e24, 0x8f59ea, 0x6eca30, 0x23c7d6];
  for (let i = 0; i < 6; i++) {
    const ax = x + (i % 2 ? 0.398 : -0.398) * r,
      ay = y + (Math.floor(i / 2) - 1) * 0.625 * r;
    g.oval(
      ax,
      ay,
      z + 0.17 * r,
      [0.316 * r, 0.259 * r, 0.077 * r],
      tiles[i],
      0,
      0,
      0.491,
    );
    if (i === 2 || i === 3) g.gem(ax, ay, z + 0.263 * r, 0.157 * r, cream);
    else
      g.oval(
        ax,
        ay,
        z + 0.245 * r,
        [0.132 * r, 0.109 * r, 0.011 * r],
        0xffffff,
        0,
        4,
      );
  }
}
