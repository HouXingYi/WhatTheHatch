import {
  type Kit,
  white,
  gold,
  candy,
  candyDark,
  charcoal,
  jam,
  navy,
  lemon,
  blush,
  ice,
} from "./kit";
import { mirror, cos, sin } from "../../model/mesh";
import {
  camera,
  dial,
  bell,
  canopy,
  ear,
  syrup,
  pawIcon,
  bolt,
  waffle,
  drops,
} from "./props";
import { brooch, coronet, fins } from "./regalia";
import { pincer, crabLegs } from "./claws";

export function crabColors(slot: number): [number, number, number] {
  switch (slot) {
    case 37:
      return [0xff673b, 0x693c94, 0xde91ff];
    case 38:
      return [0xf84a2c, 0xb32728, white];
    case 39:
      return [0xfd6031, 0xa63129, 0x89cbb5];
    case 40:
      return [0xfe819f, 0xef3875, creamShade];
    case 41:
      return [gold, 0x343247, lemon];
    case 42:
      return [0x779ff9, 0x194481, white];
    case 69:
      return [0xff7131, charcoal, white];
    default:
      return [0xff7434, 0xe54a25, candy];
  }
}
const creamShade = 0xffd4c5;
function crabFace(g: Kit) {
  const { slot: n, main: c } = g,
    stern = n === 39;
  g.oval(0, 0.586, 0.046, [0.654, 0.367, 0.568], c, 0, g.fantasy);
  g.oval(0, 0.671, 0.404, [0.46, 0.31, 0.338], c, 0, g.fantasy);
  mirror((s) => {
    const h = stern ? 0.721 : n === 40 ? 0.846 : n === 37 ? 0.921 : 0.927;
    g.tube(c, [
      [s * 0.233, 0.579, 0.521, 0.072],
      [s * 0.18, h, 0.757, 0.054],
    ]);
    g.oval(
      s * 0.19,
      h,
      0.75,
      [0.129, 0.162, 0.109],
      n === 69 || n === 76 || n === 40 ? g.main : white,
    );
    g.at(s * 0.19, h, n === 40 ? 0.86 : 0.808, 1, () => {
      g.eye(
        0,
        0,
        0.011,
        0.105,
        n === 41 || n === 42 ? charcoal : 0x8c4238,
        stern ? "sly" : n === 40 && s < 0 ? "happy" : "awake",
      );
    });
  });
  const h = stern ? 0.574 : 0.628;
  if (stern || n === 42) {
    g.pen(
      charcoal,
      0.014,
      [-0.109, h - 0.019, 0.731],
      [0, h + 0.017, 0.745],
      [0.109, h - 0.026, 0.731],
    );
  } else {
    g.oval(0, h, 0.73, [0.11, 0.093, 0.029], charcoal, 0, 1);
    g.oval(0, h - 0.035, 0.75, [0.078, 0.054, 0.021], blush, 0, 1);
  }
  if (n === 40)
    g.move(28, () =>
      g.tube(candyDark, [
        [0, 0.591, 0.754, 0.056],
        [0.013, 0.582, 0.866, 0.067],
        [-0.071, 0.618, 0.981, 0.056],
        [-0.077, 0.669, 0.926, 0.003],
      ]),
    );
}
function foldPhone(g: Kit) {
  const { deep: d, accent: k } = g;
  g.move(21, () => {
    mirror((s) => {
      g.at(
        0,
        1.946,
        0,
        1,
        () => {
          g.box(0, -0.773, 0, 0.976, 0.834, 0.092, k, 2);
          g.box(0, -0.782, s * 0.07, 0.88, 0.745, 0.063, d);
          if (s > 0) {
            g.box(0, -0.789, 0.131, 0.788, 0.663, 0.018, 0x6338b9);
            for (let i = 0; i < 4; i++) {
              const x = ((i % 2) - 0.5) * 0.725,
                y = -0.505 - 0.548 * Math.floor(i / 2);
              g.box(
                x,
                y,
                0.158,
                0.254,
                0.206,
                0.024,
                [0x37d586, 0x34ace7, 0xe23679, gold][i],
                0,
              );
              if (i === 2) g.gem(x, y, 0.197, 0.124, white);
              else if (i === 3) g.at(x, y, 0.191, 0.751, () => pawIcon(g));
              else if (i === 1) {
                g.oval(x, y, 0.19, [0.133, 0.088, 0.032], white);
                g.oval(
                  x - 0.065,
                  y - 0.061,
                  0.195,
                  [0.047, 0.045, 0.014],
                  white,
                );
              } else
                g.tube(
                  white,
                  [
                    [x - 0.094, y + 0.109, 0.19, 0.051],
                    [x - 0.037, y - 0.014, 0.19, 0.027],
                    [x + 0.094, y - 0.092, 0.19, 0.05],
                  ],
                  1,
                );
            }
            g.box(0, -1.374, 0.157, 0.131, 0.016, 0.014, white, 1);
            for (let j = 0; j < 4; j++)
              g.box(
                0.501 + 0.048 * j,
                -0.251 + 0.011 * j,
                0.16,
                0.014,
                0.018 + 0.012 * j,
                0.012,
                white,
                4,
              );
          }
          if (s < 0) g.at(-0.538, -0.43, -0.123, 1, () => camera(g, d));
        },
        -0.79 * s,
      );
    });
    g.oval(0, 1.946, 0, [0.981, 0.121, 0.125], d, 0, 0, 0.424);
    if (g.star > 2)
      mirror((s) =>
        g.at(s * 0.936, 1.948, 0, 0.806, () => brooch(g, s), 0, s * 1.53),
      );
    for (let i = -1; i <= 1; i++)
      g.oval(0.614 * i, 1.946, 0, [0.254, 0.136, 0.148], k, 0, 2, 0.439);
  });
}
function windingKey(g: Kit) {
  // Backplate, recessed fasteners and two finger holes.
  g.at(0, 1.163, -0.496, 0.914, () => {
    g.ring([0, 0, 0.047], 0.647, 0.03, g.deep);
    g.oval(0, 0, 0, [0.566, 0.566, 0.045], g.accent, 0, 2);
    for (let i = 0; i < 4; i++) {
      const x = 0.697 * sin((i * Math.PI) / 2),
        y = 0.697 * cos((i * Math.PI) / 2);
      g.oval(x, y, 0.094, 0.055, gold, 0, 2);
      g.oval(x, y, 0.138, [0.014, 0.043, 0.021], charcoal);
    }
    g.oval(0, 0, 0, [0.206, 0.206, 0.084], g.deep);
    g.box(0, 0, -0.107, 0.067, 0.062, 0.129, gold, 2);
    g.at(
      0,
      0,
      -0.243,
      1,
      () => {
        mirror((s) => g.ring([s * 0.158, 0, 0], 0.164, 0.047, gold));
        g.oval(0, 0, 0, 0.088, gold, 0, 2);
      },
      0,
      0,
      -0.42,
    );
  });
}
function battery(g: Kit) {
  const { deep: d, accent: k } = g;
  g.oval(0, 1.303, -0.226, [0.991, 0.664, 0.687], d, 0, g.fantasy, 0.696);
  g.oval(1.019, 1.33, -0.226, [0.188, 0.233, 0.241], 0xe0e2ff, 0, 2, 0.551);
  mirror((s) => {
    g.ring([s * 0.776, 1.303, -0.226], 0.561, 0.091, gold, [s, 0, 0]);
    g.move(23, () =>
      g.at(s * 0.69, 0.48, 0.543, 1, () => {
        const col = s < 0 ? jam : navy;
        g.tube(col, [
          [-s * 0.168, 0.064, -0.143, 0.043],
          [s * 0.213, 0.45, -0.094, 0.046],
          [s * 0.312, 0.53, 0.311, 0.047],
          [s * 0.206, 0.293, 0.563, 0.052],
          [0.017, 0.081, 0.529, 0.043],
        ]);
        g.oval(0, 0.093, 0.128, [0.181, 0.19, 0.235], g.main);
        g.at(
          0,
          0.028,
          0.511,
          1,
          () => {
            g.box(0, 0, 0, 0.127, 0.124, 0.192, col);
            mirror((j) =>
              g.tube(
                gold,
                [
                  [0.059 * j, 0, 0.173, 0.056],
                  [0.087 * j, 0.008, 0.297, 0.044],
                  [0.03 * j, 0, 0.39, 0.011],
                ],
                2,
              ),
            );
            g.box(0, 0.13, -0.03, 0.071, 0.009, 0.019, white);
            if (s < 0) g.box(0, 0.13, -0.03, 0.018, 0.01, 0.072, white);
          },
          0.35,
          -s * 0.556,
        );
      }),
    );
  });
  g.at(0, 1.283, -0.899, 1, () => {
    g.box(0, 0, 0, 0.437, 0.198, 0.024, g.main);
    g.box(0, 0, -0.024, 0.394, 0.153, 0.015, navy);
    for (let i = 0; i < 7; i++)
      g.box(
        (i - 3) * 0.106,
        0.007,
        -0.041,
        i % 2 ? 0.013 : 0.03,
        0.121,
        0.007,
        white,
        1,
      );
  });
  g.at(0, 1.33, 0.434, 1, () => {
    g.box(0, 0, 0, 0.584, 0.148, 0.053, charcoal);
    for (let i = -2; i <= 2; i++)
      g.box(
        i * 0.214,
        0,
        0.064,
        0.088,
        0.106,
        0.021,
        i === 2 ? k : 0x52f63a,
        4,
      );
  });
  g.at(0, 1.951, -0.23, 1.007, () => coronet(g));
  g.at(0, 1.551, 0.465, 1, () => bolt(g, 0.362, 0.263, k), -0.191);
  g.move(39, () =>
    g.at(0, 0.162, 1.298, 1, () => bolt(g, 0.512, 0.282), 0, 0.184, 1.47),
  );
}
function conchSundae(g: Kit) {
  const { accent: k, deep: d } = g;
  g.at(0, 0.562, -1.394, 0.847, () => waffle(g, 1.511, 0.9), 1.089);
  g.oval(0, 1.211, -0.294, [0.858, 0.362, 0.798], k);
  g.at(0, 1.344, -0.226, 1, () => syrup(g, 0.916, 0.391, d));
  g.at(0, 0, -0.146, 1, () => {
    g.tube(
      k,
      Array.from({ length: 30 }, (_, i) => {
        const a = i * 0.497,
          r = 0.827 - i * 0.023;
        return [
          sin(a) * r,
          1.287 + i * 0.024,
          -0.113 + cos(a) * r,
          0.21 - i * 0.002,
        ];
      }),
    );
    g.tube(
      candy,
      Array.from({ length: 24 }, (_, i) => {
        const a = i * 0.497,
          r = 0.953 - i * 0.023;
        return [sin(a) * r, 1.353 + i * 0.024, -0.113 + cos(a) * r, 0.064];
      }),
    );
  });
  g.at(0.087, 2.163, -0.14, 1, () => {
    g.oval(0, 0, 0, [0.196, 0.226, 0.181], jam, 0.371, 2);
    for (const i of [-1, 0, 1]) {
      g.oval(
        i * 0.088,
        0.19,
        0.014,
        [0.056, 0.154, 0.057],
        0x72b42d,
        -i * 0.91,
      );
      for (let j = 0; j < 2; j++)
        g.dot(
          0.088 * i,
          -0.115 + j * 0.127,
          0.161 - 0.03 * Math.abs(i),
          0.018,
          white,
        );
    }
  });
}
function sky(g: Kit) {
  g.cloud(0, 1.202, -0.234, 1.071, white);
  g.cloud(0, 1.661, -0.303, 0.883, 0xefedff);
  g.puff(-0.29, 1.594, 0.208, 0.468);
  for (let i = 0; i < 6; i++) {
    g.tube(
      [0xff697c, 0xff9c28, lemon, 0x50d68c, ice, 0x9672f6][i],
      Array.from({ length: 16 }, (_, j) => {
        const a = -0.44 + j * 0.186,
          r = 0.701 - i * 0.073;
        return [
          0.197 + r * sin(a),
          1.412 + r * cos(a),
          0.217 + 0.082 * i,
          0.053,
        ];
      }),
      1,
    );
  }
  g.puff(0.811, 1.205, 0.449, 0.273);
  g.puff(-0.405, 1.324, 0.557, 0.318);
  g.tube(
    0xbab5ef,
    Array.from({ length: 12 }, (_, i) => [
      -0.401 + 0.013 * i * sin(i * 0.537),
      1.331 + 0.013 * i * cos(i * 0.537),
      0.863,
      0.018,
    ]),
    1,
  );
  g.move(22, () => g.at(0, 0.178, -0.134, 1, () => drops(g, 4, 0.937)));
}
function hat(g: Kit) {
  const panda = g.slot === 69,
    col = panda ? charcoal : g.accent;
  g.oval(0, 1.207, -0.228, [0.981, 0.829, 0.891], white);
  if (!panda)
    g.puff(0.238, 0.878, -1.031, 0.244, g.star === 1 ? white : g.accent);
  mirror((s) => {
    g.move(21, () => {
      if (panda) {
        g.oval(s * 0.727, 1.819, -0.195, [0.291, 0.299, 0.272], charcoal);
        g.oval(s * 0.687, 1.811, -0.005, 0.139, navy);
      } else {
        g.at(
          s * 0.434,
          1.796,
          -0.206,
          0.993,
          () => ear(g, white, col),
          -0.21,
          0,
          -s * 0.56,
        );
      }
    });
    if (panda) {
      g.oval(
        s * 0.331,
        1.581,
        0.489,
        [0.184, 0.222, 0.126],
        charcoal,
        s * 0.553,
      );
      g.eye(s * 0.299, 1.623, 0.609, 0.083, 0x9b5840);
      g.pen(
        charcoal,
        0.014,
        [0, 1.507, 0.646],
        [s * 0.067, 1.456, 0.667],
        [s * 0.146, 1.496, 0.619],
      );
      g.move(23, () =>
        g.at(
          s * 0.696,
          0.421,
          0.692,
          1,
          () => {
            g.puff(0, 0.045, -0.186, 0.234);
            g.oval(0, -0.066, 0.077, [0.322, 0.331, 0.216], charcoal);
            g.at(0, -0.068, 0.102, 1.267, () => g.pads());
          },
          -0.231,
          s * 0.207,
          s * -0.219,
        ),
      );
    } else {
      g.move(23, () =>
        g.at(
          s * 0.664,
          0.451,
          0.686,
          1,
          () => {
            g.tube(g.main, [
              [0, 0.042, -0.121, 0.176],
              [0.017, 0.026, 0.204, 0.228],
              [0.009, -0.062, 0.546, 0.149],
              [0, -0.137, 0.929, 0.004],
            ]);
            for (let i = 0; i < 3; i++)
              g.oval(
                0,
                0.008 - 0.027 * i,
                0.257 + i * 0.148,
                [0.217 - 0.043 * i, 0.213 - 0.049 * i, 0.022],
                gold,
                0,
                1,
              );
            for (let i = -1; i <= 1; i++)
              g.oval(
                0.082 * i,
                0.237,
                -0.072,
                [0.069, 0.203, 0.069],
                0x80c428,
                -i * 0.568,
              );
          },
          0.266,
          -s * 0.272,
        ),
      );
    }
  });
  if (panda) g.oval(0, 1.554, 0.626, [0.094, 0.049, 0.04], charcoal);
  for (let i = 0; i < 11; i++) {
    const a = (i - 5) * 0.266;
    g.oval(
      0.847 * sin(a),
      1.149 - 0.251 * sin(a) ** 2,
      -0.033 + 0.697 * cos(a),
      0.163,
      white,
    );
  }
}
export function crab(g: Kit) {
  const { slot: n, main: c, accent: k } = g;
  crabLegs(g, c);
  crabFace(g);
  if (n === 37) {
    g.oval(0, 1.037, -0.116, [0.589, 0.468, 0.561], g.deep);
    g.at(0, 0.047, -0.152, 0.965, () => foldPhone(g), 0, 1.471);
  }
  if (n === 38) {
    g.tube(charcoal, [
      [0, 0.589, -0.061, 0.061],
      [0, 1.667, -0.143, 0.057],
    ]);
    g.oval(0, 0.967, -0.142, [0.651, 0.438, 0.489], g.deep);
    g.move(21, () => {
      g.at(
        0,
        1.094,
        -0.116,
        1.266,
        () => canopy(g, 8, c, c, true),
        -0.093,
        0.39,
        -0.086,
      );
      g.at(0, 1.734, -0.093, 0.914, () => coronet(g));
      g.tube(0x824330, [
        [0, 1.604, -0.116, 0.058],
        [0.021, 2.147, -0.097, 0.074],
        [0.191, 2.257, -0.076, 0.077],
        [0.279, 2.197, -0.05, 0.064],
        [0.28, 2.079, 0, 0.029],
      ]);
    });
  }
  if (n === 39) {
    windingKey(g);
    g.at(0, 1.163, -0.224, 0.914, () => dial(g, k, true));
    g.oval(0, 0.993, 0.412, [0.519, 0.23, 0.272], k);
    g.jewel(0, 1.023, 0.691, 0.14, gold);
    g.oval(0, 0.918, 0.476, [0.458, 0.188, 0.209], charcoal);
    mirror((s) =>
      g.at(s * 0.578, 1.923, -0.112, 1.144, () => bell(g), 0, 0, -s * 0.581),
    );
    g.tube(
      gold,
      [
        [-0.366, 1.986, -0.191, 0.034],
        [0, 2.287, -0.19, 0.037],
        [0.366, 1.986, -0.191, 0.034],
      ],
      2,
    );
    mirror((s) => g.at(s * 0.88, 1.517, -0.191, 0.948, () => fins(g, s)));
    g.at(0, 1.599, 0.082, 0.457, () => g.jewel(0, 0, 0, 0.191, gold));
  }
  if (n === 40) {
    conchSundae(g);
    mirror((s) => g.at(s * 0.758, 1.386, 0.195, 1.021, () => brooch(g, s)));
  }
  if (n === 41) battery(g);
  if (n === 42) {
    sky(g);
    g.at(-0.162, 1.996, -0.157, 1.204, () => coronet(g));
    mirror((s) => g.at(s * 0.869, 1.417, -0.05, 0.937, () => fins(g, s)));
  }
  if (n >= 69) {
    hat(g);
    mirror((s) => g.at(s * 0.632, 1.747, 0.247, 0.961, () => brooch(g, s)));
  }
  if (n < 69 && n !== 41)
    mirror((s) => {
      if (n === 39 && s < 0)
        g.tube(c, [
          [-0.52, 0.458, 0.218, 0.108],
          [-0.729, 0.761, 0.487, 0.119],
          [-0.832, 1.196, 0.496, 0.094],
        ]);
      if (n === 39 && s < 0)
        g.at(
          -0.783,
          1.206,
          0.549,
          0.967,
          () => pincer(g, s, c),
          -1.173,
          0.324,
          -0.271,
        );
      else
        g.at(
          0.667 * s,
          0.391,
          0.571,
          0.871,
          () => pincer(g, s, c),
          0.385,
          -s * 0.177,
          0.173 * s,
        );
    });
  g.crest(0, 0.416, 0.629, 0.673);
}
