import {
  type Kit,
  white,
  gold,
  charcoal,
  cream,
  blush,
  caramel,
  lemon,
  candy,
  jam,
  ice,
  navy,
  type Curve,
} from "./kit";
import { mirror, sin, cos, turn } from "../../model/mesh";
import {
  dial,
  bell,
  canopy,
  pawIcon,
  bolt,
  drops,
  dippedCone,
  waffle,
  shell,
  ear,
} from "./props";
import { brooch, fins } from "./regalia";
import { pincer, crabLegs } from "./claws";

export function catColors(slot: number): [number, number, number] {
  return [
    slot === 35 ? 0xff9032 : 0xffab3b,
    caramel,
    slot === 35 ? lemon : slot === 32 ? gold : white,
  ];
}
function frontPaws(
  g: Kit,
  x: number,
  y: number,
  z: number,
  k: number,
  pads = false,
) {
  mirror((s) =>
    g.at(
      s * x,
      y,
      z,
      k,
      () => {
        g.oval(0, 0, 0, [0.242, 0.231, 0.19], white);
        if (pads) g.at(0, -0.018, -0.023, 0.962, () => g.pads());
        else
          for (let i = -1; i <= 1; i++)
            g.oval(0.111 * i, -0.104, 0.038, [0.088, 0.123, 0.167], white);
      },
      pads ? -0.153 : 0.361,
      0,
      -s * 0.243,
    ),
  );
}
export function stripes(g: Kit, points: Curve) {
  // Bands follow the direction of the tail, including the hook at the tip.
  g.move(24, () => {
    const sample = (i: number, j: number, t: number) =>
      points[i].map((n, k) => n * (1 - t) + t * points[j][k]) as Curve[number];
    g.tube(g.main, points, g.fantasy);
    for (let i = 1; i < points.length; i++) {
      const p = sample(i - 1, i, 0.247),
        q = sample(i - 1, i, 0.65);
      p[3] *= 1.061;
      q[3] *= 1.061;
      g.tube(g.deep, [p, q]);
    }
    const [x, y, z, r] = points[points.length - 1];
    g.oval(x, y, z, r, g.main, 0, g.fantasy);
  });
}
function earTuft(g: Kit, s: number) {
  const x = 0.443 * s;
  g.tube(g.main, [
    [x, 0.257, 0.014, 0.243],
    [s * 0.541, 0.466, 0.014, 0.178],
    [s * 0.669, 0.716, 0.016, 0.001],
  ]);
  g.tube(
    blush,
    [
      [x, 0.32, 0.181, 0.102],
      [s * 0.503, 0.45, 0.126, 0.116],
      [s * 0.607, 0.612, 0.088, 0.002],
    ],
    1,
  );
}
function cheek(g: Kit, s: number, c: number) {
  for (let i = 0; i < 3; i++) {
    const y = 0.047 - i * 0.103;
    g.tube(c, [
      [s * 0.472, y + 0.031, 0.15, 0.096],
      [s * 0.636, y, 0.182, 0.112],
      [s * (0.884 - 0.031 * i), y - 0.079 * i, 0.144, 0],
    ]);
  }
}
function kitten(g: Kit) {
  const { slot: n, main: c, deep: d } = g,
    spike = n === 35,
    alarm = n === 33;
  g.oval(0, 0, 0, [0.714, 0.578, 0.564], c, 0, g.fantasy);
  g.oval(0, -0.195, 0.164, [0.653, 0.387, 0.439], white);
  mirror((s) => {
    earTuft(g, s);
    if (n === 75 || n === 35)
      g.at(s * 0.599, 0.091, 0.238, 0.86, () => fins(g, s));
    else if (g.star >= 4 || s === 1)
      g.at(s * 0.557, 0.382, 0.167, 0.759, () => brooch(g, s, 0.833));
    if (!alarm) cheek(g, s, spike ? cream : white);
    const mood =
      n === 32
        ? "sly"
        : spike
          ? "panic"
          : n === 33 || n === 36
            ? "nap"
            : n === 31
              ? "happy"
              : "awake";
    if (n === 68)
      g.oval(
        s * 0.309,
        0.012,
        0.451,
        [0.225, 0.206, 0.09],
        charcoal,
        -s * 0.59,
      );
    g.at(
      0.312 * s,
      0.014,
      n === 68 ? 0.563 : 0.522,
      1,
      () =>
        g.eye(
          0,
          0,
          0,
          spike ? 0.207 : n === 68 ? 0.105 : n === 32 ? 0.169 : 0.163,
          spike || n === 32 ? gold : 0x9b542c,
          mood,
        ),
      0,
      s * 0.376,
    );
    if (n !== 68)
      g.oval(
        0.402 * s,
        -0.165,
        0.502,
        [0.097, 0.047, 0.042],
        blush,
        s * 0.053,
        1,
      );
    for (let i = 0; i < 2; i++) {
      if (spike) {
        g.at(
          s * 0.472,
          -0.105 + i * 0.063,
          0.462,
          1,
          () => bolt(g, 0.654 - i * 0.104, 0.262, lemon),
          0,
          s * 0.262,
          -s * (1.473 - i * 0.26),
        );
      } else
        g.pen(
          charcoal,
          0.011,
          [s * 0.414, -0.128 - i * 0.084, 0.485],
          [s * 0.593, -0.122 - i * 0.108, 0.463],
          [s * 0.946, -0.105 - i * 0.166, 0.356],
        );
      g.tube(
        d,
        [
          [s * 0.63, 0.203 - i * 0.177, 0.177, 0.062],
          [s * 0.611, 0.142 - i * 0.159, 0.307, 0.046],
          [s * 0.5, 0.092 - i * 0.095, 0.454, 0],
        ],
        1,
      );
    }
  });
  for (let i = -1; i <= 1; i++)
    g.tube(
      d,
      [
        [i * 0.126, 0.53, -0.21, 0.06],
        [i * 0.139, 0.428, 0.315, 0.052],
        [
          i * 0.178,
          0.263 + 0.08 * Math.abs(i),
          0.501 - 0.061 * Math.abs(i),
          0.001,
        ],
      ],
      1,
    );
  if (n === 75)
    mirror((s) =>
      g.at(
        s * 0.211,
        0.363,
        -0.152,
        0.972,
        () => ear(g),
        -0.348,
        0,
        -s * 0.398,
      ),
    );
  g.oval(
    0,
    -0.083,
    0.617,
    [0.067, 0.041, 0.028],
    n === 68 ? charcoal : 0xe9616e,
    0,
    1,
  );
  if (spike || n === 34 || n === 75 || n === 74) {
    const radius = spike ? 0.195 : 0.119;
    g.oval(0, -0.247, 0.576, [radius * 0.811, radius, 0.047], 0x6e1f39, 0, 1);
    g.oval(
      0,
      -0.282,
      0.62,
      [radius * 0.681, radius * 0.587, 0.038],
      blush,
      0,
      1,
    );
    if (n === 34)
      g.move(36, () =>
        g.oval(0.068, -0.328, 0.641, [0.073, 0.129, 0.053], 0xef537a, 0.074, 1),
      );
    if (spike)
      mirror((s) =>
        g.tube(white, [
          [s * 0.086, -0.138, 0.618, 0.029],
          [s * 0.082, -0.201, 0.63, 0],
        ]),
      );
  } else if (n === 32)
    g.pen(
      charcoal,
      0.016,
      [-0.088, -0.189, 0.602],
      [0, -0.145, 0.614],
      [0.088, -0.189, 0.602],
    );
  else
    mirror((s) =>
      g.pen(
        charcoal,
        0.018,
        [0, -0.12, 0.623],
        [0.028 * s, -0.171, 0.622],
        [0.122 * s, -0.175, 0.613],
        [0.157 * s, -0.132, 0.594],
      ),
    );
  if (spike)
    for (let i = 0; i < 21; i++) {
      const a = (turn * i) / 21,
        r = 0.853 + 0.089 * sin(i * 7.6);
      g.tube(i % 3 === 1 ? white : c, [
        [0.502 * cos(a), 0.416 * sin(a), 0.04, 0.157],
        [0.681 * cos(a), 0.481 * sin(a), 0.094, 0.123],
        [r * cos(a + 0.078), r * 0.827 * sin(a + 0.078), 0.146, 0],
      ]);
    }
  g.crest(0, 0.23, 0.525, 0.563);
}
function body(g: Kit, long = false) {
  g.oval(
    0,
    0,
    0,
    [long ? 0.566 : 0.717, long ? 0.507 : 0.708, long ? 0.889 : 0.736],
    g.main,
    0,
    g.fantasy,
  );
  g.oval(
    0,
    -0.141,
    0.312,
    [long ? 0.455 : 0.561, long ? 0.377 : 0.553, long ? 0.527 : 0.473],
    white,
  );
  mirror((s) => {
    for (let i = -1; i <= 1; i++)
      g.tube(
        g.deep,
        [
          [0, long ? 0.403 : 0.535, -0.276 + i * 0.212, 0.081],
          [
            s * (long ? 0.421 : 0.519),
            long ? 0.263 : 0.387,
            -0.186 + 0.206 * i,
            0.097,
          ],
          [s * (long ? 0.514 : 0.667), 0.093, 0.207 * i - 0.107, 0.001],
        ],
        1,
      );
  });
}
function phone(g: Kit) {
  g.at(
    0,
    0.964,
    0.821,
    1,
    () => {
      g.box(0, 0, 0, 0.416, 0.522, 0.104, 0x513580);
      g.box(0, 0, 0.122, 0.362, 0.449, 0.029, 0x8f49d4);
      g.box(0, 0.416, 0.153, 0.116, 0.014, 0.016, navy);
      g.at(0, 0.041, 0.181, 1.521, () => pawIcon(g, 0xffcdfb));
      if (g.star >= 2) {
        for (let i = 0; i < g.star; i++)
          g.box(
            -0.163 + i * 0.081,
            -0.246,
            0.169,
            0.031,
            0.047,
            0.013,
            lemon,
            4,
          );
      }
      g.box(0.034, -0.433, 0.133, 0.118, 0.024, 0.026, white);
    },
    -0.137,
    0,
    0.116,
  );
  mirror((s) => {
    g.tube(g.main, [
      [s * 0.51, 1.042, 0.365, 0.193],
      [s * 0.595, 0.864, 0.666, 0.142],
      [s * 0.394, 0.887, 0.946, 0.142],
    ]);
  });
  frontPaws(g, 0.385, 0.967, 0.979, 0.716);
  stripes(g, [
    [0.269, 0.469, -0.467, 0.161],
    [0.795, 0.364, -0.17, 0.152],
    [0.803, 0.255, 0.516, 0.156],
    [0.62, 0.201, 1.066, 0.154],
    [0.078, 0.182, 1.129, 0.143],
    [-0.441, 0.204, 1.104, 0.141],
  ]);
  g.move(24, () =>
    g.at(
      -0.574,
      0.183,
      1.115,
      1,
      () => {
        g.box(0, 0, 0, 0.146, 0.147, 0.172, white);
        mirror((s) => g.box(-0.2, 0, 0.085 * s, 0.127, 0.043, 0.039, gold, 2));
      },
      0,
      0.154,
    ),
  );
}
function seated(g: Kit) {
  const panda = g.slot === 68;
  g.at(0, 0.747, -0.069, 1, () => body(g));
  g.move(21, () =>
    g.at(0, 1.686, 0.139, 1, () => kitten(g), 0.021, 0, panda ? -0.137 : 0.121),
  );
  mirror((s) => {
    g.oval(s * 0.524, 0.374, 0.261, [0.329, 0.331, 0.311], g.main);
    g.oval(
      s * 0.53,
      0.286,
      0.638,
      [0.22, 0.281, 0.205],
      panda ? charcoal : white,
      0.236 * s,
    );
    if (!panda) g.at(s * 0.525, 0.317, 0.673, 0.921, () => g.pads());
  });
  if (panda) {
    stripes(g, [
      [0, 0.388, -0.542, 0.127],
      [0.574, 0.427, -0.726, 0.135],
      [0.993, 0.81, -0.58, 0.156],
      [1.09, 1.204, -0.401, 0.139],
      [0.873, 1.421, -0.292, 0.145],
    ]);
    g.move(23, () =>
      mirror((s) => {
        g.tube(g.main, [
          [s * 0.481, 1.005, 0.284, 0.152],
          [s * 0.439, 0.93, 0.626, 0.161],
          [s * 0.142, 0.962 + s * 0.084, 0.76, 0.144],
        ]);
        g.oval(
          s * 0.089,
          0.973 + s * 0.131,
          0.793,
          [0.233, 0.155, 0.173],
          charcoal,
          0.418 * s,
        );
      }),
    );
  } else phone(g);
}
function raincoat(g: Kit) {
  g.at(0, 0.702, -0.286, 0.939, () => body(g));
  g.move(21, () => g.at(0, 0.829, 0.512, 0.981, () => kitten(g), 0, 0, 0.072));
  mirror((s) => g.oval(s * 0.311, 0.144, 0.863, [0.234, 0.14, 0.298], white));
  stripes(g, [
    [0.21, 0.741, -0.614, 0.117],
    [0.521, 1.164, -1.013, 0.151],
    [0.581, 1.623, -0.891, 0.147],
    [0.521, 2.004, -0.557, 0.136],
    [0.381, 2.146, -0.343, 0.149],
  ]);
  g.at(
    0.18,
    1.808,
    -0.253,
    1.187,
    () => canopy(g, 8, gold, g.main),
    0.223,
    0.136,
    -0.11,
  );
  g.move(22, () => g.at(0.181, 1.529, -0.186, 1, () => drops(g, 7, 1.116)));
  g.oval(-0.373, 0.956, 0.979, [0.052, 0.114, 0.054], ice, 0.053, 2);
  g.oval(0, 0.029, 0.124, [0.99, 0.045, 1.203], 0x87d4f7, 0, 0);
}
function alarm(g: Kit) {
  g.at(0, 0.813, -0.164, 1.101, () => body(g));
  g.at(0, 0.93, 0.377, 0.913, () => dial(g, gold, false));
  g.at(0, 1.89, 0.374, 0.826, () => kitten(g));
  g.move(21, () =>
    mirror((s) =>
      g.at(0.731 * s, 1.69, 0.12, 1.139, () => bell(g), 0, 0, -s * 0.697),
    ),
  );
  g.tube(
    gold,
    [
      [-0.593, 1.876, 0.087, 0.039],
      [-0.366, 2.334, 0.094, 0.049],
      [0, 2.409, 0.111, 0.038],
      [0.477, 2.31, 0.101, 0.041],
      [0.652, 1.857, 0.078, 0.041],
    ],
    2,
  );
  g.move(37, () => {
    g.tube(g.main, [
      [0, 0.93, 0.784, 0.077],
      [0.277, 0.811, 0.847, 0.092],
      [0.537, 0.702, 0.822, 0.101],
      [0.672, 0.469, 0.816, 0.073],
    ]);
    g.oval(0.671, 0.468, 0.816, 0.078, g.main);
    g.oval(0.316, 0.81, 0.85, [0.031, 0.112, 0.108], g.deep, -0.473);
    g.oval(0.586, 0.63, 0.816, [0.043, 0.094, 0.111], g.deep, -0.743);
    g.oval(0, 0.93, 0.842, 0.132, gold, 0, 2);
  });
  frontPaws(g, 0.344, 1.638, 0.666, 0.812);
  mirror((s) => g.oval(s * 0.648, 0.165, 0.159, [0.251, 0.159, 0.287], white));
}
function iceKitten(g: Kit) {
  g.at(0, 0.093, 0, 1, () => waffle(g, 1.199, 0.736));
  g.at(0, 1.194, 0, 1.136, () => dippedCone(g));
  g.move(21, () =>
    g.at(0, 1.88, 0.279, 0.941, () => kitten(g), -0.051, 0, 0.175),
  );
  g.move(23, () => frontPaws(g, 0.393, 1.522, 0.713, 0.761));
  g.oval(-0.523, 0.839, 0.61, [0.061, 0.073, 0.062], gold, 0, 2);
}
function electric(g: Kit) {
  g.move(28, () => g.at(0, 0.917, -0.221, 0.922, () => body(g)));
  g.move(21, () => g.at(0, 1.106, 0.511, 0.902, () => kitten(g)));
  mirror((s) => {
    for (const i of [-1, 1]) {
      g.tube(g.main, [
        [s * 0.361, 0.887, 0.509 * i, 0.197],
        [s * 0.53, 0.486, 0.634 * i, 0.122],
        [s * 0.677, 0.134, 0.796 * i, 0.106],
      ]);
      g.oval(s * 0.683, 0.124, 0.792 * i, [0.157, 0.122, 0.186], white);
      g.oval(s * 0.572, 0.379, 0.684 * i, [0.132, 0.038, 0.126], g.deep);
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 0.465;
      g.tube(i % 2 ? g.main : g.deep, [
        [s * 0.442 * sin(a), 0.91 + 0.418 * cos(a), -0.301, 0.193],
        [s * 0.618 * sin(a), 0.91 + 0.581 * cos(a), -0.347, 0.119],
        [s * 0.839 * sin(a), 0.88 + 0.821 * cos(a), -0.762, 0],
      ]);
    }
    g.move(21, () =>
      g.at(
        s * 0.301,
        1.546,
        0.387,
        1,
        () => bolt(g, 0.888, 0.287),
        0,
        0,
        -s * 0.388,
      ),
    );
  });
  g.move(24, () => {
    for (let i = 0; i < 6; i++) {
      const x = 0.383 + i * 0.093,
        y = 0.827 + i * 0.23,
        z = -0.731 - i * 0.051;
      g.oval(x, y, z, [0.221, 0.234, 0.191], i % 2 ? g.deep : g.main, -0.537);
      mirror((s) =>
        g.tube(i % 2 ? g.deep : g.main, [
          [x, y, z, 0.137],
          [x + s * 0.177, y + 0.106, z - 0.04, 0.087],
          [x + s * 0.256, y + 0.283, z - 0.093, 0],
        ]),
      );
    }
  });
}
function cloudKitten(g: Kit) {
  g.cloud(0, 0.703, 0.016, 1.077);
  g.at(0, 1.302, -0.294, 0.781, () => body(g));
  g.move(21, () =>
    g.at(0, 1.568, 0.38, 0.922, () => kitten(g), 0.24, 0, -0.149),
  );
  g.move(23, () => frontPaws(g, 0.307, 1.081, 0.773, 0.866));
  stripes(g, [
    [0.289, 1.135, -0.611, 0.143],
    [0.623, 1.672, -0.869, 0.149],
    [0.846, 2.009, -0.594, 0.125],
    [0.754, 2.304, -0.432, 0.146],
    [0.443, 2.257, -0.404, 0.133],
  ]);
  g.move(22, () => {
    g.at(0, 0.192, 0, 1, () => drops(g, 9, 0.89));
    mirror((s) =>
      g.at(
        s * 0.352,
        0.21,
        0.992,
        0.694,
        () => pawIcon(g, 0x48aafb),
        0,
        s * 0.313,
        s * 0.267,
      ),
    );
  });
}
function catShell(g: Kit) {
  crabLegs(g, jam);
  g.at(0, 1.207, -0.222, 1.093, () =>
    shell(g, candy, g.star === 5 ? gold : 0xe64069),
  );
  g.oval(0, 0.967, 0.631, [0.772, 0.709, 0.293], 0x5e193f);
  g.move(21, () => g.at(0, 1.023, 0.746, 0.822, () => kitten(g)));
  mirror((s) =>
    g.at(
      s * 0.681,
      0.465,
      0.644,
      0.928,
      () => pincer(g, s, jam),
      0.396,
      -s * 0.122,
    ),
  );
}
function leap(g: Kit) {
  g.at(0, 1.034, 0.015, 0.923, () => body(g, true));
  g.move(21, () => g.at(0, 1.584, 0.673, 0.776, () => kitten(g), -0.104));
  mirror((s) => {
    for (const i of [-1, 1]) {
      g.tube(g.main, [
        [s * 0.293, 0.944, 0.394 * i, 0.207],
        [s * 0.387, 0.713, 0.757 * i, 0.169],
        [s * 0.46, 0.629, 1.105 * i, 0.109],
      ]);
      g.oval(s * 0.455, 0.604, i * 1.132, [0.169, 0.137, 0.243], white);
    }
  });
  g.move(24, () => g.puff(0.201, 1.391, -0.79, 0.253));
}
export function cat(g: Kit) {
  switch (g.slot) {
    case 31:
    case 68:
      seated(g);
      break;
    case 32:
      raincoat(g);
      break;
    case 33:
      alarm(g);
      break;
    case 34:
      iceKitten(g);
      break;
    case 35:
      electric(g);
      break;
    case 36:
      cloudKitten(g);
      break;
    case 74:
      catShell(g);
      break;
    case 75:
      leap(g);
      break;
  }
}
