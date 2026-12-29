import { type Form } from "../../p2/sculpt";
import {
  type V,
  mirror,
  sin,
  cos,
  turn,
  ink,
  pink,
  snow,
  gold,
} from "../../model/mesh";
export { mirror, sin, cos, turn, ink, pink, snow, gold };
export type { V };
export type Knot = [...V, number];
export const cocoa = 0x48293c,
  cream = 0xffe4ae,
  sky = 0x55d8ff,
  strawberry = 0xfe405a,
  chocolate = 0x824136,
  deep = 0x392e4a,
  blush = 0xff887f,
  amber = 0xffae26;
// Each row progresses through four colourways, with the original recipe for one star.
// A light face and dark ears keep the pandas readable in every palette.
type Dyes = [number, number, number];
const jade: Dyes = [0x54d4a5, 0x129785, 0xffcf44],
  blueberry: Dyes = [0x6c9bf7, 0x3e4ba8, 0xfcf6ab],
  cherry: Dyes = [0xff889e, 0xcc4367, 0xffefba],
  lime: Dyes = [0xb2e74a, 0x50973e, 0xff983e],
  orange: Dyes = [0xff9f4e, 0xd94a40, 0x7af4ff],
  lavender: Dyes = [0xb685f5, 0x5d43bf, 0x8cffe7],
  pearl: Dyes = [0xfff2dc, 0xbe3c72, 0x4bffef],
  ice: Dyes = [0xbdf9ff, 0x316ad2, 0x41eaff],
  marine: Dyes = [0x4debc9, 0x2875a1, 0xffdf8e],
  opal: Dyes = [0xdeccff, 0x8451d6, 0xfffaf1],
  moon: Dyes = [0x292d68, 0x727afa, 0xffc23e],
  fire: Dyes = [0xbc2544, 0x6e2141, 0xffdf67],
  lagoon: Dyes = [0x0c837a, 0x10486c, 0xffce48],
  dusk: Dyes = [0x7741ac, 0x392573, 0xffcb65],
  dawn: Dyes = [0xf05d83, 0x912763, 0xffdf96],
  sun: Dyes = [0xf38e2e, 0x9f3729, 0xffeb86],
  velvet: Dyes = [0xffdfcb, 0x452366, 0xffc044],
  winter: Dyes = [0xc3f3ff, 0x133e64, 0xffd553];
const dyes: Record<number, [Dyes, Dyes, Dyes, Dyes]> = {
  2: [blueberry, orange, opal, lagoon],
  3: [jade, lavender, ice, fire],
  4: [lime, blueberry, pearl, dawn],
  5: [orange, jade, ice, moon],
  6: [cherry, lime, opal, dusk],
  7: [lavender, lime, ice, lagoon],
  9: [jade, orange, opal, moon],
  10: [cherry, jade, ice, dawn],
  11: [lime, blueberry, marine, fire],
  12: [cherry, blueberry, ice, dusk],
  13: [orange, lime, marine, moon],
  14: [jade, cherry, opal, lagoon],
  15: [blueberry, orange, ice, fire],
  16: [lavender, cherry, marine, dusk],
  17: [jade, orange, opal, moon],
  18: [cherry, lavender, ice, lagoon],
  19: [cherry, jade, opal, winter],
  20: [lavender, blueberry, marine, velvet],
  22: [jade, cherry, ice, velvet],
  23: [blueberry, orange, ice, winter],
  24: [cherry, lavender, marine, velvet],
  49: [blueberry, cherry, marine, fire],
  50: [lavender, orange, ice, lagoon],
  51: [blueberry, cherry, ice, dusk],
  52: [jade, lavender, opal, fire],
  53: [lavender, jade, ice, sun],
  54: [orange, blueberry, marine, moon],
  55: [cherry, blueberry, opal, lagoon],
  56: [lime, cherry, marine, dusk],
  57: [lavender, orange, ice, velvet],
  58: [blueberry, jade, opal, fire],
  59: [cherry, lime, ice, sun],
  60: [jade, orange, opal, moon],
  61: [lime, lavender, ice, dawn],
  62: [orange, lavender, opal, lagoon],
  63: [cherry, jade, ice, fire],
  64: [orange, lavender, marine, moon],
  65: [lime, cherry, opal, dusk],
  66: [lavender, orange, marine, dawn],
};
export class Studio {
  readonly skin: number;
  readonly shade: number;
  readonly trim: number;
  readonly enamel: number;
  constructor(
    readonly g: Form,
    readonly slot: number,
    readonly star: number,
    body: number,
    accent: number,
    piping = gold,
  ) {
    const palette = star === 1 ? [body, accent, piping] : dyes[slot][star - 2];
    [this.skin, this.shade, this.trim] = palette;
    this.enamel = star === 5 ? 5 : star === 4 ? 2 : 0;
  }
  group(index: number, draw: () => void) {
    const orig = this.g.group;
    this.g.group = index;
    draw();
    this.g.group = orig;
  }
  eye(
    x: number,
    y: number,
    z: number,
    r: number,
    style: "bright" | "fierce" | "closed" | "sleep" | "star" = "bright",
    iris = 0x955131,
  ) {
    const { g, star } = this,
      s = Math.sign(x) || 1;
    const at = (a: number, b: number, c: number): V => [
      x + s * a * r,
      y + b * r,
      z + c * r,
    ];
    if (style === "closed" || style === "sleep") {
      const k = style === "closed" ? 1 : -1;
      g.tube(
        ink,
        [
          [...at(-1, -0.13 * k, 0.036), r * 0.052],
          [...at(-0.61, 0.321 * k, 0.115), r * 0.188],
          [...at(0.09, 0.531 * k, 0.15), r * 0.231],
          [...at(0.731, 0.351 * k, 0.076), r * 0.16],
          [...at(1, -0.062 * k, -0.05), r * 0.026],
        ],
        1,
      );
    } else if (style === "star") {
      g.gem(x, y, z, r, this.trim);
      g.oval(x, y, z + 0.32 * r, r * 0.144, snow, 0, 4);
    } else {
      const tilt = style === "fierce" ? 0.283 : 0;
      g.oval(x, y, z, [r * 0.84, r, r * 0.58], ink, s * tilt, 1);
      g.oval(
        ...at(-0.04, -0.118, 0.351),
        [r * 0.639, r * 0.763, r * 0.312],
        star >= 4 ? this.trim : iris,
        s * tilt,
        1,
      );
      g.oval(
        ...at(-0.087, 0.073, 0.497),
        [r * 0.515, r * 0.626, r * 0.244],
        0x27172d,
        s * tilt,
        1,
      );
      g.oval(...at(-0.274, 0.417, 0.689), r * 0.231, 0xffffff, 0, 4);
      if (!g.draft)
        g.oval(...at(0.252, -0.143, 0.723), r * 0.101, 0xfff2cc, 0, 4);
      if (style === "fierce")
        g.tube(
          ink,
          [
            [...at(-1, 0.18, 0.48), r * 0.089],
            [...at(-0.55, 0.466, 0.59), r * 0.177],
            [...at(0.61, 1.01, 0.32), r * 0.164],
            [...at(1.24, 1.15, -0.09), 0.001],
          ],
          1,
        );
    }
    if (star >= 3 && style !== "star") {
      if (star === 3)
        g.oval(
          ...at(0.135, -1.088, -0.053),
          [r * 0.56, r * 0.153, r * 0.167],
          blush,
          s * 0.094,
          1,
        );
      else g.gem(...at(0.38, -1.16, -0.012), r * 0.4, this.trim);
    }
  }
  mouth(x: number, y: number, z: number, r: number) {
    this.g.oval(x, y, z, [r, r * 1.15, r * 0.42], 0x681833, 0, 1);
    this.g.oval(
      x,
      y - 0.507 * r,
      z + r * 0.264,
      [0.706 * r, 0.536 * r, 0.199 * r],
      0xff6475,
      0,
      1,
    );
  }
  // Rosettes, luminous glass inlays and three-pointed enamel crests on the main silhouette.
  jewel(x: number, y: number, z: number, size: number, side = 1) {
    const { star, g, trim } = this;
    if (star === 2)
      g.oval(x, y, z, [size * 0.45, size * 0.26, size * 0.45], trim, 0.39, 1);
    if (star === 3)
      for (let i = 0; i < 5; i++) {
        const a = (i * turn) / 5;
        g.oval(
          x + size * 0.38 * sin(a),
          y + size * 0.38 * cos(a),
          z,
          [0.217 * size, 0.351 * size, 0.223 * size],
          trim,
          -a,
          1,
        );
      }
    if (star >= 4) {
      g.gem(x, y, z, size, trim);
      if (star === 5) {
        for (let i = 0; i < 3; i++)
          g.oval(
            x + side * (0.68 + i * 0.36) * size,
            y + (0.1 + i * 0.27) * size,
            z - 0.24 * size * i,
            (0.15 - i * 0.027) * size,
            trim,
            0,
            4,
          );
      }
    }
  }
  crest(x: number, y: number, z: number, r: number) {
    const { star, g, trim } = this;
    if (star < 4) return;
    mirror((s) => {
      g.tube(
        trim,
        [
          [x, y, z, r * 0.11],
          [x + s * r * 0.45, y + r * 0.147, z - 0.09 * r, r * 0.092],
          [x + s * r * 0.79, y + r * 0.646, z - 0.183 * r, 0],
        ],
        2,
      );
      if (star === 5)
        g.tube(
          trim,
          [
            [x + s * r * 0.27, y + 0.11 * r, z, r * 0.121],
            [x + s * r * 0.52, y + 0.566 * r, z - 0.129 * r, r * 0.082],
            [x + s * r * 0.483, y + 0.942 * r, z - 0.289 * r, 0],
          ],
          2,
        );
    });
    g.gem(x, y + 0.18 * r, z + 0.103 * r, 0.39 * r, trim);
    if (star === 5) {
      g.gem(x, y + 0.68 * r, z + 0.051 * r, 0.28 * r, 0x5cffe7);
      g.ring([x, y - 0.052 * r, z], r * 0.71, r * 0.055, trim, [0.0001, 1, 0]);
    }
  }
}
// One-piece bicolour cat ears, whiskers, striped brows and pink paw pads.
export function catEars(a: Studio, y: number, z: number, k: number, c: number) {
  const { g } = a;
  mirror((s) => {
    g.tube(c, [
      [s * 0.301 * k, y, z, 0.22 * k],
      [s * 0.414 * k, y + 0.144 * k, z - 0.023 * k, 0.192 * k],
      [s * 0.572 * k, y + 0.419 * k, z - 0.112 * k, 0.004],
    ]);
    g.tube(
      pink,
      [
        [s * 0.346 * k, y + 0.066 * k, z + 0.154 * k, 0.071 * k],
        [s * 0.425 * k, y + 0.136 * k, z + 0.121 * k, 0.096 * k],
        [s * 0.539 * k, y + 0.342 * k, z - 0.022 * k, 0],
      ],
      1,
    );
  });
}
export function whiskers(
  a: Studio,
  y: number,
  z: number,
  k: number,
  color = ink,
) {
  mirror((s) => {
    for (let i = 0; i < 3; i++)
      a.g.tube(
        color,
        [
          [s * 0.317 * k, y - i * 0.049 * k, z, 0.012 * k],
          [s * 0.55 * k, y + (0.031 - i * 0.069) * k, z + 0.031 * k, 0.012 * k],
          [s * 0.822 * k, y + (0.135 - i * 0.137) * k, z + 0.064 * k, 0],
        ],
        1,
      );
  });
}
export function pad(
  a: Studio,
  x: number,
  y: number,
  z: number,
  r: number,
  color = deep,
) {
  const { g, star } = a;
  g.oval(
    x,
    y,
    z,
    [r, r * 1.18, r * 0.67],
    color,
    Math.sign(x) * -0.174,
    star === 5 ? 5 : 0,
  );
  g.oval(
    x,
    y - 0.26 * r,
    z + 0.603 * r,
    [r * 0.526, r * 0.464, r * 0.099],
    pink,
    0,
    1,
  );
  for (let i = -1; i <= 1; i++)
    g.oval(
      x + i * r * 0.429,
      y + r * (0.576 - 0.144 * Math.abs(i)),
      z + 0.501 * r,
      [0.171 * r, 0.223 * r, 0.107 * r],
      blush,
      -i * 0.282,
      1,
    );
}
export function pom(
  a: Studio,
  x: number,
  y: number,
  z: number,
  r: number,
  color = snow,
) {
  a.g.oval(x, y, z, [r, r * 0.93, r], color);
  for (let i = 0; i < 7; i++) {
    const angle = (turn * i) / 7;
    a.g.oval(
      x + sin(angle) * r * 0.762,
      y + cos(angle) * r * 0.755,
      z + 0.123 * r,
      r * 0.353,
      color,
    );
  }
}
export function bamboo(
  a: Studio,
  x: number,
  y: number,
  z: number,
  k: number,
  lean: number,
) {
  const { g } = a;
  const p = (h: number, r: number): Knot => [
    x + lean * h * k,
    y + h * k,
    z,
    r * k,
  ];
  g.tube(0x85b82b, [p(-0.5, 0.077), p(0.44, 0.082), p(0.5, 0.063)]);
  for (const h of [-0.48, -0.03, 0.45])
    g.tube(0x558e2e, [p(h - 0.03, 0.075), p(h, 0.098), p(h + 0.028, 0.076)]);
  mirror((s) =>
    g.tube(0xa6d832, [
      p(0.319, 0.01),
      [x + (0.338 * lean + s * 0.203) * k, y + 0.371 * k, z, 0.055 * k],
      [x + (0.338 * lean + s * 0.375) * k, y + 0.241 * k, z - 0.043 * k, 0.001],
    ]),
  );
}
