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
} from "./mesh";
export const panda: Sculpt = (g, star) => {
  const dark = [0, 0x39263d, 0x223e50, 0x693453, 0x483591, 0x24234a][star];
  const fur = [0, 0xfff6e9, 0xfaffdc, 0xffe6dd, 0xdffaff, 0xfff7db][star];
  const bell = [0, 0xff3e4d, 0x24c3b4, 0xff6d8a, 0x5386ef, 0xffb42e][star];
  const trim = star === 5 ? 0x45e4de : gold;
  const o = g.oval.bind(g);
  o(0, 0.74, 0, [0.86, 0.78, 0.74], fur);
  o(0, 0.46, -0.71, 0.22, fur);
  mirror((s) => {
    g.group = s > 0 ? 11 : 0;
    o(s * 0.731, 0.921, 0, [0.252, 0.48, 0.343], dark, 0.48 * s);
    g.group = 0;
    o(s * 0.69, 0.36, 0.4, [0.37, 0.38, 0.36], dark, -s * 0.33);
    o(s * 0.7, 0.263, 0.71, [0.164, 0.13, 0.072], pink, s * 0.32, 1);
    for (let j = -1; j <= 1; j++)
      o(
        s * (0.69 + j * 0.136),
        0.511 - 0.05 * j * j,
        0.722,
        [0.055, 0.066, 0.051],
        pink,
        -0.3 * j,
        1,
      );
  });
  // Recessed porcelain clock face and twelve individually indexed enamel markers.
  o(0, 0.716, 0.598, [0.587, 0.578, 0.19], star > 1 ? gold : dark, 0, 2);
  o(0, 0.716, 0.671, [0.515, 0.511, 0.144], star === 5 ? 0x21315b : snow, 0, 1);
  for (let j = 0; j < 12; j++) {
    const a = (j * turn) / 12,
      x = 0.418 * sin(a),
      y = 0.716 + 0.414 * cos(a);
    if (star >= 3 && j % 3 === 0) g.gem(x, y, 0.773, 0.074, bell);
    else
      o(
        x,
        y,
        0.759,
        [0.022, j % 3 ? 0.048 : 0.067, 0.019],
        star === 5 ? gold : dark,
        -a,
        1,
        0.56,
      );
  }
  g.line(
    dark === 0x24234a ? gold : dark,
    0.033,
    [0, 0.716, 0.822],
    [-0.185, 0.849, 0.816],
  );
  g.group = 1;
  g.line(bell, 0.028, [0, 0.716, 0.843], [0.23, 0.971, 0.833]);
  g.group = 0;
  o(0, 0.716, 0.85, 0.078, trim, 0, 2);
  o(0, 1.534, 0.028, [0.89, 0.702, 0.71], fur, 0, 0, 0.87);
  mirror((s) => {
    o(s * 0.393, 1.585, 0.657, [0.186, 0.247, 0.077], dark, -s * 0.81, 1);
    g.group = 2;
    g.line(
      0x180f2d,
      0.032,
      [s * 0.291, 1.64, 0.738],
      [s * 0.384, 1.582, 0.749],
      [s * 0.476, 1.551, 0.734],
    );
    g.group = 0;
    o(s * 0.591, 1.389, 0.566, [0.106, 0.053, 0.054], pink, 0, 1);
    if (star >= 2) o(s * 0.6, 1.41, 0.62, [0.049, 0.012, 0.01], snow, 0, 1);
  });
  o(0, 1.55, 0.744, [0.096, 0.054, 0.039], ink, 0, 1);
  o(0, 1.325, 0.711, [0.142, 0.146, 0.045], 0x562039, 0, 1);
  o(0, 1.278, 0.747, [0.11, 0.081, 0.026], 0xff7881, 0, 1);
  g.group = 3;
  g.line(gold, 0.038, [0, 2.1, 0], [0, 2.444, 0]);
  o(0, 2.49, 0.005, [0.178, 0.084, 0.084], gold, 0, 2, 0.48);
  g.group = 4;
  mirror((s) => {
    // Bell caps and their dark undersides meet along the tilted rim.
    o(0.634 * s, 2.095, 0.03, [0.441, 0.144, 0.416], ink, -s * 0.51);
    o(0.708 * s, 2.237, 0.03, [0.411, 0.291, 0.388], bell, -s * 0.51, 2);
    o(0.666 * s, 2.15, 0.03, [0.453, 0.078, 0.448], bell, -s * 0.51, 2);
    o(0.843 * s, 2.481, 0.03, [0.138, 0.048, 0.126], trim, -s * 0.51, 2);
    o(0.698 * s - 0.077, 2.34, 0.355, [0.072, 0.032, 0.026], snow, 0.5, 1);
    if (star >= 4) {
      g.gem(s * 0.734, 2.26, 0.42, 0.086, trim);
      g.gem(s * 0.733, 2.26, -0.36, 0.086, trim);
    }
  });
  g.group = 0;
  if (star >= 3) {
    g.gem(0, 1.93, 0.64, 0.099, star === 5 ? gold : bell);
    mirror((s) =>
      o(s * 0.112, 1.936, 0.611, [0.054, 0.02, 0.023], trim, 0.52 * s, 1),
    );
  }
  if (star === 5) {
    for (let i = -1; i <= 1; i++)
      g.gem(
        0.26 * i,
        1.57 - 0.08 * i * i,
        -0.681 + Math.abs(i) * 0.018,
        0.118 - Math.abs(i) * 0.05,
        gold,
      );
  }
};
