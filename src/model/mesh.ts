export type V = [number, number, number];
type Knot = [number, number, number, number];
export const { sin, cos, PI } = Math,
  turn = 2 * PI;
const cross = (a: V, b: V): V => [
  a[1] * b[2] - b[1] * a[2],
  a[2] * b[0] - b[2] * a[0],
  a[0] * b[1] - a[1] * b[0],
];
const norm = ([x, y, z]: V): V => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const delta = (a: number[], b: number[]): V => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
export const mirror = (fn: (side: number) => void) => {
  fn(-1);
  fn(1);
};
export const ink = 0x321e35,
  snow = 0xfff6df,
  pink = 0xff8590,
  gold = 0xffbb28;
type Surface = {
  steps: number;
  rings: number;
  sample: (u: number, v: number) => V;
  color: number;
  finish: number;
  reverse: boolean;
  group: number;
};
export type Geometry = { vertices: Float32Array; indices: Uint16Array };

// One indexed surface buffer. The last two channels select the finish and the motion group.
export class Mesh {
  private surfaces: Surface[] = [];
  private vertexCount = 0;
  private indexCount = 0;
  group = 0;
  constructor(private low: boolean) {}
  surface(
    steps: number,
    rings: number,
    sample: (u: number, v: number) => V,
    color: number,
    finish = 0,
    reverse = false,
  ) {
    this.vertexCount += (steps + 1) * (rings + 1);
    this.indexCount += steps * rings * 6;
    this.surfaces.push({
      steps,
      rings,
      sample,
      color,
      finish,
      reverse,
      group: this.group,
    });
  }

  // Record each attachment's transform and material before sampling. Advancing
  // one chunk resumes at a row boundary, including transported tube frames.
  *build(): Generator<void, Geometry, void> {
    if (this.vertexCount > 65535) throw Error("单模型超出 16 位索引");
    const vertices = new Float32Array(this.vertexCount * 11);
    const indices = new Uint16Array(this.indexCount);
    let vi = 0,
      ii = 0,
      batch = 0;
    for (const { steps, rings, sample, color, finish, reverse, group } of this
      .surfaces) {
      const start = vi / 11;
      const red = (color >> 16) / 255,
        green = ((color >> 8) & 255) / 255,
        blue = (color & 255) / 255;
      for (let j = 0; j <= rings; j++) {
        const v = j / rings,
          d = 0.0001,
          lat = Math.min(0.999, Math.max(0.001, v));
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const du = delta(sample(u + d, lat), sample(u - d, lat)),
            dv = delta(sample(u, lat + d), sample(u, lat - d));
          const n = norm(reverse ? cross(dv, du) : cross(du, dv)),
            point = sample(u, v);
          vertices[vi++] = point[0];
          vertices[vi++] = point[1];
          vertices[vi++] = point[2];
          vertices[vi++] = n[0];
          vertices[vi++] = n[1];
          vertices[vi++] = n[2];
          vertices[vi++] = red;
          vertices[vi++] = green;
          vertices[vi++] = blue;
          vertices[vi++] = finish;
          vertices[vi++] = group;
          if (i && j) {
            const k = start + j * (steps + 1) + i;
            indices[ii++] = k;
            indices[ii++] = k - 1;
            indices[ii++] = k - steps - 2;
            indices[ii++] = k;
            indices[ii++] = k - steps - 2;
            indices[ii++] = k - steps - 1;
          }
        }
        batch += steps + 1;
        if (batch >= 96) {
          batch = 0;
          yield;
        }
      }
    }
    return { vertices, indices };
  }
  oval(
    x: number,
    y: number,
    z: number,
    r: number | V,
    col: number,
    tilt = 0,
    finish = 0,
    power = 1,
  ) {
    const [w, h, b] = typeof r === "number" ? [r, r, r] : r;
    const n =
      (Math.max(w, h, b) > 0.39 ? 32 : Math.max(w, h, b) > 0.14 ? 20 : 12) /
      (this.low ? 2 : 1);
    const p = (v: number) => Math.sign(v) * Math.abs(v) ** power;
    const s = sin(tilt),
      c = cos(tilt);
    this.surface(
      n,
      Math.max(5, n / 2),
      (u, v) => {
        const a = turn * u,
          t = PI * (v - 0.5),
          l = w * p(sin(a) * cos(t)),
          m = h * p(sin(t));
        return [
          x + c * l - s * m,
          y + c * m + s * l,
          z + b * p(cos(a) * cos(t)),
        ];
      },
      col,
      finish,
    );
  }
  // Catmull-Rom centreline and a transported frame keep coiling limbs continuous.
  tube(color: number, knots: Knot[], finish = 0) {
    const length = knots.length - 1;
    const at = (t: number) => {
      const v = Math.max(0, Math.min(length, t * length)),
        i = Math.min(length - 1, Math.floor(v)),
        f = v - i;
      const a = knots[Math.max(0, i - 1)],
        b = knots[i],
        c = knots[i + 1],
        d = knots[Math.min(length, i + 2)];
      return b.map(
        (x, k) =>
          x +
          0.5 *
            f *
            (c[k] -
              a[k] +
              f *
                (2 * a[k] -
                  5 * x +
                  4 * c[k] -
                  d[k] +
                  f * (3 * (x - c[k]) + d[k] - a[k]))),
      );
    };
    let axis: V = [0, 0, 1];
    const frames = new Map<number, (u: number) => V>();
    this.surface(
      this.low ? 7 : 12,
      length * (this.low ? 2 : 4),
      (u, v) => {
        let frame = frames.get(v);
        if (!frame) {
          const center = at(v),
            t = norm(delta(at(v + 0.0001), at(v - 0.0001)));
          if (!frames.size && Math.abs(t[2]) > 0.88) axis = [1, 0, 0];
          const b = norm(cross(t, axis)),
            a = cross(b, t);
          axis = a;
          frame = (u: number) =>
            a.map(
              (x, i) =>
                center[i] +
                Math.max(0.0001, center[3]) *
                  (x * cos(turn * u) + b[i] * sin(turn * u)),
            ) as V;
          frames.set(v, frame);
        }
        return frame(u);
      },
      color,
      finish,
    );
  }
  line(color: number, r: number, ...pts: V[]) {
    this.tube(
      color,
      pts.map((p) => [...p, r]),
      1,
    );
    for (const p of [pts[0], pts[pts.length - 1]])
      this.oval(...p, r, color, 0, 1);
  }
  gem(x: number, y: number, z: number, r: number, color = gold) {
    this.surface(
      8,
      2,
      (u, v) => {
        const a = turn * u,
          l = r * (0.69 + 0.31 * cos(a * 4)) * sin(PI * v);
        return [x + sin(a) * l, y + cos(a) * l, z + r * (v - 0.5) * 0.7];
      },
      color,
      2,
    );
  }
  finish(): Geometry {
    const builder = this.build();
    let step = builder.next();
    while (!step.done) step = builder.next();
    return step.value;
  }
}
export type Sculpt = (g: Mesh, star: number) => void;
