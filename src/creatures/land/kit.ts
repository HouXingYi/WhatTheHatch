import { Form } from "../../p2/sculpt";
import { cos, sin, turn, mirror, type V } from "../../model/mesh";

export const white = 0xfff8e1,
  cream = 0xffe5aa,
  blush = 0xff8592,
  charcoal = 0x33243e,
  jam = 0xeb354d,
  caramel = 0xba4b20,
  navy = 0x242245,
  gold = 0xffb52c,
  ice = 0x8eeafc,
  lemon = 0xffeb51,
  candy = 0xffacc7,
  candyDark = 0xe23c76;
export type Curve = [number, number, number, number][];
// Each swatch defines fur, secondary markings and raised trim.
const colors: [number, number, number][][] = [
  [],
  [],
  [
    [0x65deae, 0x247d78, 0xeaff8b],
    [0x58b9f1, 0x235299, 0xffffb6],
    [0xf2e396, 0x8d482e, 0xff9657],
    [0xb8d3ff, 0x43458f, 0xff727e],
    [0xd197ed, 0x70275f, 0xe9ef63],
    [0xff9075, 0x932f76, 0x74fff1],
  ],
  [
    [0xff7d91, 0xc13069, 0xffdd8e],
    [0xc485fd, 0x53429f, 0xffdeff],
    [0x45d7cf, 0x593091, 0xff76ec],
    [0xf8a8dd, 0x8b47a1, 0xffe7b1],
    [0xee769a, 0xaf264d, 0xffe1f8],
    [0xfcab5e, 0xb94124, 0x93efe2],
  ],
  [
    [0x6d59ce, 0x352272, 0x7cfff4],
    [0x2e7dd1, 0x28376e, 0xffce5e],
    [0x27bba9, 0x356b9f, 0xa1ffff],
    [0xdd5d59, 0x823a75, 0xffd838],
    [0xe6ecff, 0x465796, 0x67d8ff],
    [0x8f64c1, 0x823269, 0xf992d2],
  ],
  [
    [0x253575, 0x098cbe, 0xffc938],
    [0xfff0c6, 0xa44a2c, 0xffae2a],
    [0x863f67, 0x4a2541, 0xffce65],
    [0xffeddc, 0x3e3275, 0xffbb44],
    [0x214d63, 0x4abb97, 0xffcb43],
    [0x292244, 0x894774, 0xffb432],
  ],
];
type Project = (v: V) => V;
// Nested attachments use their own origin. Only the destination mesh retains vertices.
export class Kit extends Form {
  private project: Project = (v) => v;
  readonly main: number;
  readonly deep: number;
  readonly accent: number;
  readonly enamel: number;
  readonly fantasy: number;
  constructor(
    private output: Form,
    public slot: number,
    public star: number,
    base: number,
    shadow: number,
    detail: number,
  ) {
    super(output.draft);
    const shade = colors[star]?.[(slot - 25) % 6];
    this.main = shade?.[0] ?? base;
    this.deep = shade?.[1] ?? shadow;
    this.accent = shade?.[2] ?? detail;
    this.enamel = star >= 4 ? 2 : 0;
    this.fantasy = star === 5 ? 5 : 0;
  }
  override surface(
    steps: number,
    rings: number,
    fn: (u: number, v: number) => V,
    col: number,
    finish = 0,
    flip = false,
  ) {
    // Thin piping, fur and tiny inlays do not need the density of the head.
    if (steps === 12) {
      if (rings % 4 === 0) {
        steps = 9;
        rings = (3 * rings) / 4;
      } else if (rings === 6 && !this.draft) {
        steps = 10;
        rings = 5;
      }
    } else if (steps === 7 && this.draft) steps = 6;
    this.output.group = this.group;
    const project = this.project;
    this.output.surface(
      steps,
      rings,
      (u, v) => project(fn(u, v)),
      col,
      finish,
      flip,
    );
  }
  at(
    x: number,
    y: number,
    z: number,
    k: number,
    draw: () => void,
    pitch = 0,
    yaw = 0,
    roll = 0,
  ) {
    const old = this.project;
    const c = cos(pitch),
      s = sin(pitch),
      a = cos(yaw),
      b = sin(yaw),
      d = cos(roll),
      e = sin(roll);
    this.project = ([u, v, w]) => {
      const i = v * c - w * s,
        j = v * s + w * c,
        h = u * a + j * b;
      return old([
        x + k * (h * d - i * e),
        y + k * (h * e + i * d),
        z + k * (j * a - u * b),
      ]);
    };
    draw();
    this.project = old;
  }
  move(id: number, draw: () => void) {
    const old = this.group;
    this.group = id;
    draw();
    this.group = old;
  }
  box(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    c: number,
    f = 0,
    tilt = 0,
  ) {
    this.oval(x, y, z, [rx, ry, rz], c, tilt, f, 0.34);
  }
  // Tapered strokes vary with expression and read as ink at thumbnail size.
  pen(col: number, w: number, ...points: V[]) {
    this.tube(
      col,
      points.map(([x, y, z], i) => [
        x,
        y,
        z,
        i === 0 || i === points.length - 1 ? w * 0.235 : w,
      ]),
      1,
    );
  }
  dot(x: number, y: number, z: number, r: number, c = white) {
    this.oval(x, y, z, r, c, 0, 1);
  }
  eye(
    x: number,
    y: number,
    z: number,
    r: number,
    col = 0xc27722,
    mood: "awake" | "nap" | "happy" | "sly" | "panic" = "awake",
  ) {
    this.at(x, y, z, r, () => {
      if (mood === "nap" || mood === "happy") {
        const s = mood === "nap" ? -1 : 1;
        this.pen(
          charcoal,
          0.17,
          [-1, -s * 0.18, -0.088],
          [-0.57, s * 0.164, 0],
          [0, s * 0.301, 0.021],
          [0.6, s * 0.158, 0],
          [1, -s * 0.23, -0.09],
        );
        return;
      }
      if (mood === "panic" || mood === "sly") {
        this.oval(0, 0, 0, [1.08, 1.17, 0.39], white);
        this.oval(
          -Math.sign(x) * 0.128,
          -0.05,
          0.363,
          [0.567, 0.852, 0.157],
          col,
          0,
          1,
        );
        this.oval(
          -Math.sign(x) * 0.128,
          0.074,
          0.469,
          [0.218, 0.632, 0.123],
          charcoal,
          0,
          1,
        );
        if (mood === "sly") {
          const s = Math.sign(x);
          this.oval(
            0,
            0.798,
            0.381,
            [1.33, 0.508, 0.19],
            this.main,
            0.39 * s,
            1,
          );
          this.pen(
            charcoal,
            0.19,
            [-s * 1.12, -0.076, 0.375],
            [0, 0.309, 0.638],
            [s * 1.31, 0.969, 0.398],
          );
        }
      } else {
        this.oval(0, 0, 0, [1, 1.153, 0.566], charcoal, 0, 1);
        this.oval(0, -0.214, 0.245, [0.839, 0.833, 0.41], col, 0, 1);
        this.oval(-0.044, 0.136, 0.448, [0.643, 0.82, 0.312], 0x271933, 0, 1);
        if (!this.draft) this.dot(0.357, -0.637, 0.568, 0.116, 0xffe994);
      }
      this.dot(-0.317, 0.548, 0.638, 0.253, 0xffffff);
    });
  }
  pads(c = blush) {
    this.oval(0, -0.061, 0.2, [0.129, 0.115, 0.036], c, 0, 1);
    for (const i of [-1, 0, 1])
      this.oval(
        i * 0.123,
        0.105 - Math.abs(i) * 0.037,
        0.185,
        [0.047, 0.068, 0.036],
        c,
        -0.239 * i,
        1,
      );
  }
  cloud(
    x: number,
    y: number,
    z: number,
    r: number,
    c = 0xfffdfe,
    n = 7,
    squash = 1,
  ) {
    this.oval(x, y, z, [r * 0.84, r * 0.497 * squash, r * 0.82], c);
    for (let i = 0; i < n; i++) {
      const a = (i * turn) / n;
      const lobe = r * (0.32 + 0.061 * sin(i * 7.11));
      this.oval(
        x + r * 0.631 * sin(a),
        y + r * 0.121 * cos(i * 9.2) * squash,
        z + r * 0.631 * cos(a),
        [lobe, lobe * squash, lobe],
        c,
      );
    }
  }
  puff(x: number, y: number, z: number, r: number, c = white) {
    this.oval(x, y, z, r, c);
    for (let i = 0; i < 6; i++)
      this.oval(
        x + r * 0.699 * sin((i * turn) / 6),
        y + r * 0.705 * cos((i * turn) / 6),
        z + r * 0.217 * cos(i * 6.8),
        r * 0.463,
        c,
      );
  }
  // Four pointed appliqué and glossy inset, facing the local camera.
  jewel(x: number, y: number, z: number, r: number, c = this.accent) {
    this.gem(x, y, z, r, c);
    this.dot(x - r * 0.044, y + r * 0.031, z + r * 0.288, r * 0.132, white);
  }
  // Each species supplies attachment points fitting its anatomy.
  crest(x: number, y: number, z: number, w: number) {
    if (this.star < 2) return;
    this.at(x, y, z, w, () => {
      if (this.star === 2) {
        this.dot(0, 0, 0, 0.078, white);
        mirror((s) => this.dot(s * 0.137, -0.044, -0.025, 0.042, this.deep));
      } else if (this.star === 3) {
        for (let i = 0; i < 5; i++)
          this.oval(
            0.091 * sin((turn * i) / 5),
            0.091 * cos((turn * i) / 5),
            0,
            [0.052, 0.084, 0.043],
            candy,
            (-i * turn) / 5,
            1,
          );
        this.dot(0, 0, 0.043, 0.057, gold);
      } else {
        this.jewel(0, 0, 0.016, 0.183);
        mirror((s) => {
          this.tube(
            this.accent,
            [
              [s * 0.046, -0.06, 0, 0.043],
              [s * 0.163, -0.014, -0.016, 0.055],
              [s * 0.27, 0.116, -0.039, 0],
            ],
            2,
          );
          if (this.star === 5) {
            this.jewel(s * 0.22, 0.057, 0.01, 0.079, white);
            this.oval(s * 0.093, 0.07, 0.005, 0.038, candyDark, 0, 2);
          }
        });
        if (this.star === 5) this.ring([0, 0, 0], 0.125, 0.012, gold);
      }
    });
  }
}
