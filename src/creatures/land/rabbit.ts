import {
  type Kit,
  white,
  gold,
  charcoal,
  candy,
  blush,
  lemon,
  jam,
} from "./kit";
import { sin, cos, mirror, turn } from "../../model/mesh";
import { brooch, coronet, fins } from "./regalia";
import { camera, ear, syrup, cherry, dial, bell, bolt } from "./props";
export function rabbitColors(slot: number): [number, number, number] {
  if (slot === 46) return [0xa64b29, 0x512531, 0xffd18b];
  if (slot === 47) return [0x433787, 0x2b2157, lemon];
  if (slot === 70) return [white, charcoal, blush];
  return [white, slot === 45 ? jam : 0xfb7298, blush];
}
function phoneEar(g: Kit, s: number) {
  g.at(
    s * 0.287,
    1.664,
    0.169,
    0.977,
    () => {
      g.oval(0, 0.031, -0.011, [0.167, 0.087, 0.107], g.deep, 0, 2);
      g.box(0, 0.479, 0, 0.282, 0.473, 0.083, g.deep);
      g.box(0, 0.52, 0.046, 0.231, 0.377, 0.056, candy);
      g.box(0, 0.856, 0.107, 0.089, 0.017, 0.022, charcoal);
      g.at(-s * 0.092, 0.756, -0.093, 0.707, () =>
        camera(g, g.star === 1 ? blush : g.main),
      );
      g.at(0, 0.339, -0.089, 0.709, () => g.gem(0, 0, 0, 0.166, white));
      const green = s === -1;
      g.oval(0, 0.516, 0.109, [0.144, 0.142, 0.034], green ? 0x6cd531 : jam);
      if (green)
        g.tube(
          white,
          [
            [-0.06, 0.61, 0.146, 0.03],
            [-0.066, 0.485, 0.159, 0.026],
            [0.082, 0.461, 0.142, 0.03],
          ],
          1,
        );
      else
        g.tube(
          white,
          [
            [-0.106, 0.487, 0.14, 0.031],
            [0, 0.547, 0.157, 0.026],
            [0.109, 0.479, 0.14, 0.033],
          ],
          1,
        );
    },
    -0.056,
    0.117 * s,
    -0.385 * s,
  );
}
function halfUmbrella(g: Kit, s: number) {
  g.at(
    s * 0.256,
    1.596,
    0.181,
    1,
    () => {
      g.oval(0, 0.384, 0, [0.114, 0.447, 0.103], g.main);
      g.oval(0, 0.356, 0.07, [0.064, 0.366, 0.044], g.accent, 0, 1);
      for (let i = 0; i < 4; i++) {
        const pt = (u: number, v: number): [number, number, number] => {
          const a = ((i + u) * turn) / 4,
            r = 0.598 * sin(v * 1.41);
          return [
            r * sin(a),
            0.739 + 0.297 * cos(v * 1.41) - 0.071 * cos(turn * u) * v ** 3,
            r * cos(a),
          ];
        };
        g.surface(7, 6, pt, i % 2 ? g.deep : candy, 0, true);
        g.tube(
          0x8e2a54,
          Array.from({ length: 5 }, (_, j) => [...pt(0, j / 4), 0.014]),
          1,
        );
        g.oval(...pt(0, 1), 0.049, gold);
      }
      g.oval(0, 1.061, 0, 0.071, gold, 0, 2);
    },
    -0.062,
    0.066 * s,
    -s * 0.416,
  );
}
function waferEar(g: Kit, s: number) {
  g.at(
    s * 0.261,
    1.723,
    0.032,
    0.929,
    () => {
      g.oval(0, 0.382, 0, [0.186, 0.521, 0.118], 0xe59737);
      if (!g.draft)
        for (let i = 0; i < 4; i++)
          mirror((j) =>
            g.tube(0xffc274, [
              [-0.156, 0.141 + 0.111 * i - 0.119 * j, 0.062, 0.012],
              [0, 0.184 + 0.131 * i, 0.119, 0.017],
              [0.145, 0.199 + 0.121 * i + 0.123 * j, 0.059, 0.012],
            ]),
          );
    },
    -0.16,
    0,
    -0.683 * s,
  );
}
function clockEar(g: Kit, s: number) {
  g.at(
    s * 0.199,
    1.619,
    0.353,
    s > 0 ? 1.116 : 0.914,
    () => {
      ear(g, white, candy);
      g.tube(
        g.deep,
        [
          [0, 0.151, 0.119, 0.022],
          [0, 0.561, 0.148, 0.034],
          [0, 0.717, 0.134, 0.018],
        ],
        1,
      );
      g.gem(0, 0.694, 0.127, 0.104, g.deep);
      g.oval(0, 0.12, 0.131, 0.086, gold, 0, 2);
    },
    -0.354,
    0,
    -s * (s > 0 ? 0.389 : 0.666),
  );
}
function nightEar(g: Kit, s: number) {
  g.at(
    s * 0.176,
    1.574,
    0.111,
    1,
    () => {
      for (let i = 0; i < 7; i++) {
        const a = i * 0.317;
        g.oval(
          s * 0.586 * (1 - cos(a)),
          0.836 * sin(a),
          0,
          0.144 + 0.031 * sin(i * 11.7),
          i % 3 ? 0xfffbfc : 0xe5dcff,
        );
        g.oval(
          s * 0.586 * (1 - cos(a)) - 0.044,
          0.841 * sin(a) + 0.064,
          0,
          0.112,
          0xfaf2ff,
        );
      }
      const x = s * 0.771;
      g.tube(
        gold,
        [
          [x, 0.721, -0.031, 0.009],
          [x, 0.403, -0.031, 0.012],
        ],
        1,
      );
      if (s < 0) {
        g.tube(
          gold,
          Array.from({ length: 11 }, (_, i) => {
            const a = 0.749 + i * 0.518;
            return [
              x - s * 0.147 * sin(a),
              0.356 + 0.147 * cos(a),
              0.012,
              0.071 * sin((i * Math.PI) / 10),
            ];
          }),
          2,
        );
      } else {
        g.jewel(x, 0.378, 0, 0.127, gold);
        g.jewel(x + 0.212, 0.468, -0.066, 0.087, lemon);
        g.jewel(x - 0.238, 0.276, -0.054, 0.079, gold);
      }
    },
    -0.261,
  );
}
function rabbitHead(g: Kit) {
  const { slot: n, main: c, deep: d } = g;
  g.oval(0, 0, 0, [0.623, 0.531, 0.503], c, 0, g.fantasy);
  g.oval(
    0,
    -0.126,
    0.112,
    [0.66, 0.382, 0.448],
    n === 46 ? c : n === 70 ? white : g.star > 1 ? 0xfff5e6 : c,
  );
  mirror((s) => {
    if (n === 70) {
      g.oval(s * 0.257, 0.023, 0.453, [0.124, 0.193, 0.092], d, -s * 0.483);
      g.eye(s * 0.237, 0.009, 0.539, 0.087, 0x906343);
    } else {
      const mood = n === 48 ? "nap" : n === 44 || n === 46 ? "happy" : "awake";
      g.at(
        s * 0.269,
        0.017,
        0.485,
        1,
        () => g.eye(0, 0, 0, 0.119, n === 45 ? 0x873032 : g.deep, mood),
        0,
        s * 0.276,
      );
    }
    for (let i = 0; i < 3; i++)
      g.tube(c, [
        [s * 0.518, -0.054 - i * 0.057, 0.104, 0.12],
        [s * 0.659, -0.047 - i * 0.071, 0.127, 0.041],
        [s * 0.725, -0.033 - i * 0.081, 0.083, 0],
      ]);
    g.oval(
      s * 0.379,
      -0.138,
      0.469,
      [0.091, 0.057, 0.037],
      n === 46 ? 0xf88a5d : blush,
      s * -0.081,
      1,
    );
  });
  g.oval(
    0,
    -0.065,
    0.559,
    [0.049, 0.029, 0.028],
    n === 46 || n === 70 ? d : 0xb33859,
    0,
    1,
  );
  mirror((s) =>
    g.pen(
      charcoal,
      0.012,
      [0, -0.082, 0.572],
      [s * 0.072, -0.145, 0.578],
      [s * 0.142, -0.095, 0.547],
    ),
  );
  if (n === 70) g.box(0, -0.191, 0.563, 0.061, 0.065, 0.026, white);
  else if (n !== 48) {
    g.oval(0, -0.213, 0.548, [0.104, 0.123, 0.031], 0x5a1935, 0, 1);
    g.oval(0, -0.252, 0.574, [0.077, 0.071, 0.022], blush, 0, 1);
  }
  if (n === 70 || n === 48 || n === 44)
    mirror((s) => g.at(s * 0.489, 0.228, 0.239, 0.811, () => brooch(g, s)));
  else if (n !== 46)
    mirror((s) => g.at(s * 0.566, 0.143, 0.113, 0.854, () => fins(g, s)));
  else g.at(0.479, 0.183, 0.357, 0.857, () => brooch(g, 1));
  g.crest(0, 0.228, 0.463, 0.633);
}
function frontFeet(g: Kit, s: number) {
  g.at(
    s * 0.211,
    0.419,
    0.444,
    0.997,
    () => {
      g.oval(0, 0, 0, [0.151, 0.366, 0.142], g.main, -s * 0.239);
      g.oval(-s * 0.031, -0.256, 0.063, [0.157, 0.133, 0.181], g.main);
      if (!g.draft)
        for (const i of [-1, 1])
          g.oval(
            0.057 * i - s * 0.029,
            -0.259,
            0.239,
            [0.009, 0.042, 0.012],
            0xc27485,
            0,
            1,
          );
    },
    -0.228,
  );
}
function seated(g: Kit) {
  const { slot: n, main: c, deep: d } = g;
  g.oval(
    0,
    0.59,
    n === 46 ? -0.021 : -0.134,
    [n === 46 ? 0.637 : 0.549, 0.579, 0.642],
    n === 46 ? g.accent : c,
    0,
    g.fantasy,
  );
  g.oval(0, 0.539, 0.079, [0.379, 0.482, 0.411], n === 46 ? g.accent : white);
  if (n !== 46 && n !== 48)
    g.at(0, 0.695, 0.55, 0.794, () => brooch(g, 1, 0.661));
  g.puff(0.508, 0.642, -0.599, 0.244, n === 46 ? c : white);
  mirror((s) => {
    g.oval(s * 0.426, 0.47, -0.186, [0.292, 0.39, 0.406], c);
    g.oval(s * 0.391, 0.129, 0.024, [0.197, 0.138, 0.263], c);
    if (n !== 46) {
      frontFeet(g, s);
      for (let i = 0; i < 3; i++)
        g.oval(
          s * (0.087 + 0.109 * i),
          0.744 + 0.061 * i,
          0.431 - 0.016 * i,
          0.136,
          white,
        );
    }
  });
  g.move(21, () => g.at(0, 1.294, 0.239, 0.95, () => rabbitHead(g)));
  if (n === 43) g.move(38, () => mirror((s) => phoneEar(g, s)));
  else if (n === 44) g.move(38, () => mirror((s) => halfUmbrella(g, s)));
  else if (n === 46) {
    g.move(21, () => mirror((s) => waferEar(g, s)));
    g.move(21, () =>
      g.at(0, 1.551, 0.247, 0.926, () => syrup(g, 0.691, 0.311, d)),
    );
    g.move(21, () => g.at(0.109, 1.934, 0.264, 0.924, () => cherry(g)));
    g.at(0, 0.718, -0.011, 1, () => syrup(g, 0.667, 0.328, d));
    for (let i = 0; i < 8; i++) {
      const a = (i * turn) / 8;
      g.box(
        0.621 * sin(a),
        0.472 + 0.108 * sin(i * 9),
        0.603 * cos(a),
        0.059,
        0.051,
        0.048,
        d,
        0,
        0.48,
      );
    }
    g.oval(0, 0.038, -0.039, [0.88, 0.043, 0.697], d);
  } else if (n === 48) {
    g.move(21, () => mirror((s) => nightEar(g, s)));
    g.cloud(0, 0.359, -0.034, 1.071, 0xf5f3ff, 7, 0.674);
    g.move(28, () => g.cloud(0, 0.693, 0.476, 0.499));
  }
}
function blackBelt(g: Kit) {
  const { deep: d } = g;
  g.oval(0, 0.657, -0.131, [0.619, 0.635, 0.609], white);
  g.oval(0, 0.834, -0.127, [0.609, 0.394, 0.621], d);
  g.oval(0, 0.533, 0.331, [0.501, 0.509, 0.273], white);
  mirror((s) => {
    g.at(
      s * 0.584,
      0.352,
      0.371,
      1.187,
      () => {
        g.oval(0, 0, 0, [0.282, 0.309, 0.229], white);
        g.pads();
      },
      -0.209,
      s * 0.247,
      -s * 0.631,
    );
    g.move(23, () =>
      g.oval(s * 0.211, 0.701, 0.522, [0.133, 0.312, 0.151], d, -s * 0.23),
    );
  });
  g.move(21, () => {
    g.at(0, 1.539, 0.137, 1.106, () => rabbitHead(g), 0, 0, 0.066);
    mirror((s) => {
      const from = [0.37, 1.946, -0.151],
        x = s * 0.939;
      g.tube(d, [
        [s * from[0], from[1], from[2], 0.153],
        [s * 0.687, 2.203, -0.08, 0.183],
        [x, 1.944, 0.042, 0.187],
        [s * 1.061, 1.429, 0.121, 0.229],
        [s * 1.229, 1.188, 0.031, 0.183],
      ]);
      g.oval(s * 1.232, 1.19, 0.025, 0.187, d);
      g.tube(
        g.star >= 3 ? g.accent : 0x47304d,
        [
          [s * 0.843, 1.98, 0.211, 0.034],
          [s * 0.971, 1.711, 0.273, 0.066],
          [s * 1.093, 1.397, 0.317, 0.081],
          [s * 1.174, 1.224, 0.201, 0],
        ],
        1,
      );
    });
  });
}
function sprint(g: Kit) {
  const electric = g.slot === 47,
    c = g.main;
  g.oval(0, 0.894, -0.146, [0.36, 0.342, 0.914], c, 0, g.fantasy);
  g.oval(0, 0.783, -0.141, [0.299, 0.271, 0.837], white);
  g.puff(0, 1.059, -1.041, 0.16, c);
  if (electric) {
    g.at(0, 1.164, -0.506, 0.838, () => coronet(g));
    mirror((s) => {
      // The flanks curve under the shoulders. Split the lightning at its return stroke.
      const stripe = g.accent;
      g.tube(
        stripe,
        [
          [0.319 * s, 0.876, 0.267, 0.003],
          [0.351 * s, 0.923, 0.084, 0.046],
          [0.367 * s, 0.978, -0.178, 0.026],
        ],
        4,
      );
      g.tube(
        stripe,
        [
          [0.361 * s, 0.978, -0.17, 0.026],
          [0.368 * s, 0.901, -0.079, 0.054],
          [0.391 * s, 0.863, -0.016, 0.039],
        ],
        4,
      );
      g.tube(
        stripe,
        [
          [0.369 * s, 0.879, -0.027, 0.039],
          [0.352 * s, 0.951, -0.274, 0.043],
          [0.329 * s, 1.023, -0.449, 0.003],
        ],
        4,
      );
      g.gem(0.459 * s, 0.937, -0.602, 0.101, stripe);
    });
  }
  mirror((s) => {
    g.oval(s * 0.267, 0.861, -0.613, [0.224, 0.237, 0.287], c);
    for (const i of [-1, 1]) {
      const z = i === 1 ? 0.561 : -0.631;
      g.tube(c, [
        [s * 0.219, 0.847, z, 0.144],
        [s * 0.286, 0.701, z + 0.33 * i, 0.123],
        [s * 0.301, 0.476, z + i * 0.574, 0.087],
      ]);
      g.oval(
        s * 0.293,
        0.419,
        z + i * 0.581,
        [0.104, 0.124, 0.209],
        electric ? g.accent : white,
      );
    }
  });
  if (electric) {
    g.move(21, () => {
      g.oval(0, 1.141, 0.743, [0.439, 0.353, 0.531], c);
      g.oval(0, 1.011, 0.829, [0.367, 0.2, 0.457], white);
      mirror((s) => {
        g.oval(
          0.311 * s,
          1.141,
          1.041,
          [0.124, 0.142, 0.094],
          lemon,
          0.453 * s,
        );
        g.at(
          s * 0.326,
          1.146,
          1.079,
          1,
          () => g.eye(0, 0, 0, 0.092, 0xa85126, "sly"),
          0,
          s * 0.661,
        );
        g.at(
          s * 0.197,
          1.358,
          0.612,
          1,
          () => {
            g.oval(0, 0.24, 0, [0.12, 0.361, 0.122], c);
            g.at(
              0,
              0.137,
              0,
              1,
              () => g.move(42, () => bolt(g, 1.286, 0.538, g.accent)),
              0,
              s * 0.761,
            );
          },
          -0.812,
          -s * 0.179,
          -s * 0.348,
        );

        g.at(s * 0.386, 1.184, 0.867, 1.037, () => fins(g, s));
      });
      g.oval(0, 1.061, 1.281, [0.063, 0.049, 0.038], gold);
      g.at(0, 1.327, 1.171, 1, () => g.crest(0, 0, 0, 0.584), -0.563);
    });
  } else {
    g.move(21, () => {
      g.at(0, 1.442, 0.583, 0.719, () => rabbitHead(g));
      g.move(38, () => mirror((s) => clockEar(g, s)));
    });
    g.at(0.444, 0.716, 0.127, 0.613, () => dial(g, g.deep), 0.084, 1.457);
    mirror((s) => {
      g.at(0.504 * s, 1.244, 0.148, 0.802, () => bell(g), 0, 0, -s * 0.597);
      g.at(0.497 * s, 0.726, -0.45, 0.968, () => fins(g, s));
    });
    g.at(-0.437, 0.716, 0.127, 0.613, () => dial(g, g.deep), 0.084, -1.457);
  }
}
export function rabbit(g: Kit) {
  if (g.slot === 70) blackBelt(g);
  else if (g.slot === 45 || g.slot === 47) sprint(g);
  else seated(g);
}
