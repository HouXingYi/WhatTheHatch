import { Mesh, type V, sin, cos, turn } from "../model/mesh";
// More silhouettes, fewer invisible subdivisions on the small fittings.
export class Form extends Mesh {
  constructor(public draft: boolean) {
    super(draft);
  }
  surface(
    n: number,
    k: number,
    f: (u: number, v: number) => V,
    c: number,
    m = 0,
    flip = false,
  ) {
    super.surface(
      n === 32 ? 24 : n === 20 ? 14 : n,
      n === 32 ? 14 : n === 20 ? 9 : k,
      f,
      c,
      m,
      flip,
    );
  }
  // Swept cubic locks with a broad root, a ridge and a long curved tip.
  plume(
    c: number,
    w: number,
    a: V,
    b: V,
    d: V,
    e: V,
    finish = 0,
    depth = 0.68,
  ) {
    const point = (t: number, i: number) =>
      a[i] * (1 - t) ** 3 +
      3 * t * (1 - t) ** 2 * b[i] +
      3 * t * t * (1 - t) * d[i] +
      t ** 3 * e[i];
    this.surface(
      this.draft ? 6 : 10,
      this.draft ? 6 : 11,
      (u, v) => {
        const y = point(v + 0.001, 1) - point(v - 0.001, 1),
          z = point(v + 0.001, 2) - point(v - 0.001, 2);
        const r = w * (1 - v) * (0.48 + 2.55 * v);
        const q = (r * sin(turn * u)) / (Math.hypot(y, z) || 1);
        return [
          point(v, 0) + r * depth * cos(turn * u),
          point(v, 1) + q * z,
          point(v, 2) - q * y,
        ];
      },
      c,
      finish,
    );
  }
  ring(
    center: V,
    r: number,
    w: number,
    color: number,
    normal: V = [0, 0, 1],
    finish = 2,
  ) {
    const [x, y, z] = center,
      [i, j, k] = normal;
    const l = Math.hypot(i, k) || 1,
      a = k / l,
      b = -i / l;
    this.surface(
      this.draft ? 36 : 72,
      6,
      (u, v) => {
        const h = w * sin(turn * v),
          s = r + w * cos(turn * v),
          m = s * cos(turn * u),
          n = s * sin(turn * u);
        return [
          x + a * m + j * b * n + h * i,
          y + l * n + h * j,
          z + b * m - a * j * n + h * k,
        ];
      },
      color,
      finish,
    );
  }
  spark(x: number, y: number, z: number, r: number, side = 1) {
    for (const h of [-1, 1]) {
      this.tube(
        0xffc238,
        [
          [x, y, z, r * 0.21],
          [x + side * 0.012, y + h * r * 0.25, z, r * 0.1],
          [x, y + h * r, z, 0],
        ],
        4,
      );
      this.tube(
        0xffc238,
        [
          [x, y, z, r * 0.18],
          [x + side * 0.012, y, z + h * r * 0.21, r * 0.086],
          [x, y, z + h * r * 0.78, 0],
        ],
        4,
      );
    }
    this.oval(x + side * 0.015, y, z, r * 0.15, 0xfffada, 0, 4);
  }
}
export const stone = 0x594358,
  dark = 0x211730,
  night = 0x20235c,
  blue = 0x4048a3,
  sun = 0xffb62a,
  cream = 0xffe6b0,
  bone = 0xfff5de;
