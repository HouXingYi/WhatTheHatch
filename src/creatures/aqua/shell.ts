import {
  type Studio,
  type Knot,
  type V,
  mirror,
  sin,
  cos,
  turn,
  ink,
  snow,
  cream,
  blush,
} from "./studio";
import { snout } from "./croc";
import { spout } from "./props";

const coral = 0xf64831;
function claw(
  a: Studio,
  s: number,
  x: number,
  y: number,
  z: number,
  k: number,
) {
  const { g } = a;
  const c = a.slot === 54 ? 0xff6037 : coral;
  if (a.star === 5) {
    g.ring(
      [s * x, y, z + 0.066 * k],
      0.215 * k,
      0.035 * k,
      a.trim,
      [0, 0.001, 1],
    );
    for (let i = -1; i <= 1; i++)
      g.tube(
        a.trim,
        [
          [s * (x + 0.121 * k), y + 0.079 * k, z + i * 0.117 * k, 0.072 * k],
          [s * (x + 0.332 * k), y + 0.172 * k, z + i * 0.164 * k, 0.002],
        ],
        2,
      );
  }
  const p = (dx: number, dy: number, dz: number, r: number): Knot => [
    s * (x + dx * k),
    y + dy * k,
    z + dz * k,
    r * k,
  ];
  g.oval(s * x, y, z, [k * 0.224, k * 0.239, k * 0.267], c, s * 0.37);
  g.tube(c, [
    p(0.073, 0.071, 0.093, 0.163),
    p(0.089, -0.041, 0.26, 0.145),
    p(0.023, -0.147, 0.369, 0.091),
    p(-0.119, -0.239, 0.443, 0.001),
  ]);
  g.tube(c, [
    p(-0.098, 0.015, 0.055, 0.13),
    p(-0.191, -0.049, 0.194, 0.078),
    p(-0.16, -0.148, 0.294, 0.004),
  ]);
  if (!g.draft) {
    for (let i = 0; i < 3; i++)
      g.oval(
        s * (x + 0.161 - 0.053 * i * k),
        y + 0.107 * k,
        z + 0.183 * k + 0.052 * i * k,
        0.024,
        cream,
        0,
        1,
      );
    g.oval(
      s * (x + 0.071 * k),
      y + 0.175 * k,
      z + 0.146 * k,
      [0.071 * k, 0.034 * k, 0.047 * k],
      blush,
      s * -0.422,
      1,
    );
  }
  if (a.star > 1)
    a.jewel(s * (x + 0.147 * k), y + 0.049 * k, z + 0.247 * k, 0.093 * k, s);
}
function hermit(a: Studio) {
  const { g, slot } = a;
  const dx = slot === 54 ? 0.321 : 0,
    dy = slot === 54 ? 0.121 : 0;
  g.oval(0, 0.516, 0.301, [0.629, 0.438, 0.521], coral);
  mirror((s) => {
    for (let i = 0; i < 3; i++) {
      const u = 0.497 - i * 0.379;
      g.tube(coral, [
        [s * 0.453, 0.467, u, 0.154],
        [s * 0.779, 0.416, u + 0.101, 0.136],
        [s * 0.99, 0.063, u + 0.16, 0.001],
      ]);
    }
    g.tube(coral, [
      [s * 0.215, 0.579, 0.684, 0.048],
      [s * 0.24, 0.846 + dy, 0.795 + dx, 0.046],
    ]);
    g.oval(s * 0.24, 0.818 + dy, 0.813 + dx, [0.143, 0.181, 0.136], ink);
    a.eye(s * 0.24, 0.82 + dy, 0.878 + dx, 0.136);
    a.group(23, () => {
      g.tube(coral, [
        [s * 0.388, 0.461, 0.557, 0.142],
        [s * 0.567, 0.362, 0.896 + dx * 0.56, 0.137],
      ]);
      claw(a, s, 0.561, 0.389, 0.873 + dx * 0.56, 1.242);
    });
  });
  a.mouth(0, 0.525 + dy, 0.811 + dx * 0.925, slot === 54 ? 0.076 : 0.116);
}
function shell(a: Studio) {
  const { g, slot, skin, shade } = a;
  const c = slot === 60 ? (a.star === 1 ? 0xf9c698 : shade) : skin;
  g.oval(0, 1.067, -0.216, [0.896, 0.838, 0.909], c, 0, a.enamel);
  // A recessed aperture under a three-dimensional arch. Hermits can peek out of it.
  g.oval(0, 0.673, 0.422, [0.717, 0.548, 0.289], 0x53243c);
  const edge = (i: number, r: number): V => [
    r * cos(i),
    0.608 + r * 0.743 * sin(i),
    0.504 + 0.177 * sin(i),
  ];
  g.tube(
    slot === 60 ? cream : snow,
    Array.from(
      { length: 13 },
      (_, i): Knot => [...edge(((i - 0.25) * Math.PI) / 11.5, 0.772), 0.113],
    ),
  );
  if (slot === 60) {
    mirror((s) => {
      const spiral = Array.from({ length: 32 }, (_, i): Knot => {
        const t = (i * turn) / 16,
          r = 0.572 * (1 - (0.899 * i) / 32);
        return [
          s * (0.707 + (0.217 * i) / 32),
          1.12 + r * cos(t),
          -0.334 + r * sin(t),
          0.102 - (0.065 * i) / 32,
        ];
      });
      g.tube(a.star >= 4 ? a.trim : cream, spiral);
    });
    for (let i = -2; i <= 2; i++) {
      const angle = i * 0.483;
      g.tube(a.star >= 4 ? a.trim : 0xffa04e, [
        [0.784 * sin(angle), 1.067 + 0.756 * cos(angle), -0.244, 0.121],
        [1.089 * sin(angle), 1.067 + 1.123 * cos(angle), -0.309, 0.005],
      ]);
    }
  }
  if (slot === 65) {
    g.oval(0, 1.345, 0.263, [0.718, 0.446, 0.516], skin);
    mirror((s) => {
      a.eye(s * 0.477, 1.352, 0.642, 0.116);
      g.oval(s * 0.79, 0.988, -0.259, [0.173, 0.328, 0.345], skin, s * 0.938);
      g.oval(s * 0.221, 1.635, -1.103, [0.137, 0.32, 0.148], shade, -s * 0.862);
      for (let i = 0; i < 3; i++)
        g.oval(
          s * 0.824,
          1.299 - i * 0.099,
          -0.517 + 0.216 * i,
          0.079,
          snow,
          0,
          1,
        );
    });
    g.tube(skin, [
      [0, 1.187, -0.706, 0.252],
      [0, 1.139, -1.203, 0.164],
      [0, 1.536, -1.107, 0.111],
    ]);
    a.group(34, () => spout(a, 0, 1.801, -0.025, 0.521));
  }
  a.crest(0, 1.891, 0.108, 0.333);
}
export function crab(a: Studio) {
  const { slot, g, skin, shade } = a;
  if (slot === 54) {
    g.oval(0, 1.039, -0.257, [0.895, 1.022, 0.93], skin, 0, a.enamel);
    g.oval(0, 0.651, 0.511, [0.777, 0.568, 0.179], ink);
    g.oval(0, 0.638, 0.866, [0.386, 0.247, 0.251], coral);
    mirror((s) => {
      g.oval(s * 0.446, 1.789, 0.132, 0.262, skin);
      a.eye(s * 0.447, 1.845, 0.367, 0.153, "fierce");
      for (let i = 0; i < 4; i++) {
        const z = -0.253 - i * 0.213,
          h = 1.534 - 0.057 * i * i,
          x = 0.596 - 0.013 * i * i;
        g.oval(s * x, h, z, [0.169, 0.234, 0.132], shade, -s * 0.431, a.enamel);
        g.tube(a.star >= 4 ? a.trim : skin, [
          [s * x, h + 0.145, z, 0.099],
          [s * (x + 0.139), h + 0.309, z - 0.097, 0.001],
        ]);
      }
    });
    a.crest(0, 1.981, 0.061, 0.404);
    snout(a, [0, 1.016, 0.262], 0.826, 0.849, 0.503, skin);
  } else shell(a);
  if (slot !== 60) hermit(a);
  else {
    g.oval(0, 0.728, 0.626, [0.541, 0.452, 0.399], skin, 0, a.enamel);
    mirror((s) => {
      a.eye(s * 0.252, 0.833, 0.981, 0.134, "fierce");
      for (let i = 0; i < 3; i++) {
        a.group(5 + i, () =>
          g.tube(skin, [
            [0.144 * i * s, 0.699, 0.699, 0.156],
            [0.148 * i * s, 0.258, 0.934, 0.101],
            [s * (0.198 + i * 0.157), 0.177, 1.209, 0.068],
            [s * (0.293 + i * 0.156), 0.314, 1.168, 0.047],
            [s * (0.217 + i * 0.156), 0.346, 1.127, 0.001],
          ]),
        );
      }
      a.group(23, () => claw(a, s, 0.728, 0.427, 0.791, 1.369));
    });
  }
}
