import {
  type Sculpt,
  ink,
  snow,
  pink,
  gold,
  mirror,
  sin,
  cos,
  turn,
  PI,
  type V,
} from "./mesh";
export const umbrella: Sculpt = (g, star) => {
  const fabric = [0, 0xff4345, 0x13bdae, 0xff77a6, 0x5960de, 0x272654][star];
  const panel = [0, snow, 0xd5ffcc, 0xffecac, 0x96efff, 0xffc848][star];
  const tentacle = [0, 0xff6875, 0xff9945, 0xe66791, 0x9180ff, 0x46c6cd][star];
  const o = g.oval.bind(g);
  const point = (angle: number, r: number, y: number): V => [
    sin(angle) * r,
    y,
    cos(angle) * r,
  ];
  g.group = 5;
  o(0, 1.386, 0, [0.936, 0.389, 0.936], tentacle);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * PI) / 4;
    g.group = 6 + (i % 2);
    g.tube(tentacle, [
      [...point(a, 0.65, 1.44), 0.192],
      [...point(a, 0.855, 1.163), 0.167],
      [...point(a + 0.08, 0.901, 0.79), 0.144],
      [...point(a + 0.18, 1.088, 0.522), 0.105],
      [...point(a + 0.28, 1.222, 0.607), 0.073],
      [...point(a + 0.28, 1.242, 0.797), 0.043],
      [...point(a + 0.23, 1.168, 0.821), 0.003],
    ]);
    for (let j = 0; j < 3; j++)
      o(
        ...point(a + 0.14 + 0.045 * j, 1.009 + 0.073 * j, 0.796 - 0.083 * j),
        0.055 - j * 0.006,
        snow,
        0,
        1,
      );
  }
  g.group = 5;
  // Eight bowed fabric panels with scalloped hems. Front central panel carries the face.
  for (let i = 0; i < 8; i++) {
    const a = ((i - 0.5) * turn) / 8;
    const cap = (u: number, v: number): V => {
      const theta = 1.383 * (1 - v),
        s = sin(theta);
      return point(
        a + (u * turn) / 8,
        1.256 * s * (1 + 0.028 * sin(u * PI)),
        1.196 + 1.185 * cos(theta) + 0.131 * sin(u * PI) * s ** 6,
      );
    };
    g.surface(12, 15, cap, i % 2 ? fabric : panel);
    const edge = Array.from({ length: 10 }, (_, j) => cap(j / 9, 0));
    g.line(star >= 4 ? gold : ink, 0.018, ...edge);
    g.line(
      star >= 3 ? gold : ink,
      0.011,
      ...Array.from({ length: 9 }, (_, j) => cap(0, j / 8)),
    );
    o(...cap(0, 0), 0.068, gold, 0, 2);
    if (star >= 2 && i !== 0) {
      const p = cap(0.5, 0.23);
      o(...p, 0.066, i % 2 ? panel : fabric, 0, 1);
      if (star >= 3)
        for (const u of [0.24, 0.76]) o(...cap(u, 0.13), 0.035, snow, 0, 1);
    }
  }
  o(0, 2.413, 0, 0.116, gold, 0, 2);
  if (star === 5) g.gem(0, 2.618, 0, 0.158, gold);
  // The face follows the dome as it springs open.
  mirror((s) => {
    g.line(
      ink,
      0.036,
      [s * 0.221, 1.861, 1.035],
      [s * 0.316, 1.946, 0.971],
      [s * 0.403, 1.855, 0.991],
    );
    o(s * 0.416, 1.749, 1.079, [0.088, 0.046, 0.036], pink, 0, 1);
    if (star >= 4) g.gem(s * 0.61, 1.797, 0.985, 0.102);
  });
  o(0, 1.77, 1.128, [0.132, 0.15, 0.092], 0x581f3c, 0, 1, 0.72);
  o(0, 1.704, 1.207, [0.099, 0.074, 0.04], 0xff8184, 0, 1);
  g.group = 8;
  g.line(snow, 0.047, [0, 1.43, 0], [0, 0.414, 0]);
  g.line(
    fabric,
    0.089,
    [0, 0.51, 0],
    [0, 0.236, 0],
    [0.119, 0.143, 0],
    [0.261, 0.194, 0],
    [0.287, 0.351, 0],
  );
  o(0, 0.496, 0, [0.11, 0.055, 0.11], gold, 0, 2);
};
