import {
  type Studio,
  type Knot,
  mirror,
  cos,
  sin,
  ink,
  cream,
  snow,
  amber,
  pink,
  pad,
  pom,
  bamboo,
  blush,
  deep,
  whiskers,
  catEars,
} from "./studio";
import { snout } from "./croc";
import { tentacles } from "./tentacles";
import { pandaFace } from "./panda";
function rex(a: Studio) {
  const { g, skin, slot, enamel, shade } = a;
  const long = slot === 52;
  g.oval(0, 0.981, -0.236, [0.537, 0.647, 0.857], skin, 0, enamel);
  g.oval(0, 1.016, 0.127, [0.448, 0.611, 0.547], cream);
  a.group(24, () => {
    g.tube(
      skin,
      [
        [0, 1.232, -0.363, 0.498],
        [0.171, 0.926, -1.074, 0.251],
        [0.589, 1.035, -1.321, 0.143],
        [0.862, 1.344, -1.182, 0],
      ],
      enamel,
    );
    for (let i = 0; i < 5; i++)
      g.tube(shade, [
        [0.116 * i, 1.668 - 0.124 * i, -0.27 - 0.22 * i, 0.121],
        [0.116 * i, 1.864 - 0.139 * i, -0.373 - 0.214 * i, 0.002],
      ]);
  });
  mirror((s) => {
    const x = s * 0.518,
      z = s * 0.201 - 0.023;
    g.oval(x, 0.878, z, [0.349, 0.419, 0.387], skin, s * -0.33, enamel);
    g.tube(skin, [
      [x, 0.789, z, 0.178],
      [x, 0.471, z - 0.168, 0.149],
      [x, 0.167, z, 0.167],
    ]);
    g.oval(x, 0.185, z + 0.115, [0.294, 0.176, 0.312], skin);
    for (let i = -1; i <= 1; i++)
      g.tube(snow, [
        [x + i * 0.139, 0.136, z + 0.309, 0.09],
        [x + i * 0.177, 0.026, z + 0.511 - 0.043 * Math.abs(i), 0],
      ]);
    if (a.star === 5)
      for (let j = 0; j < 3; j++) {
        const h = 0.842 + 0.107 * j;
        g.plume(
          a.trim,
          0.102,
          [s * 0.732, h, z],
          [s * 0.831, h + 0.087, z - 0.112],
          [s * 0.872, h + 0.13, z - 0.218],
          [s * 0.91, h + 0.225, z - 0.39],
          2,
        );
      }
    if (long)
      a.group(23, () =>
        g.tube(skin, [
          [s * 0.392, 1.244, 0.131, 0.113],
          [s * 0.549, 1.114, 0.263, 0.099],
          [s * 0.571, 1.171, 0.486, 0.091],
          [s * 0.554, 1.084, 0.467, 0.012],
        ]),
      );
    else
      for (let i = 0; i < 4; i++) {
        const h = 0.253 + 0.397 * i + 0.045 * sin(3.242 * i + s),
          f = 1.003 + 0.116 * cos(i * 1.82 + s * 0.285);
        const path: Knot[] = [
          [s * 0.285, 1.147, 0.061, 0.146],
          [s * 0.586, h + 0.196, 0.221, 0.134],
          [s * f, h + 0.271, 0.374 + 0.108 * i, 0.122],
          [s * (f + 0.173), h + 0.05, 0.512, 0.091],
          [s * (f + 0.303), h - 0.046, 0.422, 0.081],
          [s * (f + 0.392), h + 0.091, 0.36, 0.049],
          [s * (f + 0.312), h + 0.172, 0.371, 0.001],
        ];
        a.group(23, () => {
          g.tube(skin, path);
          for (let j = 1; j < 5; j++) {
            const [x, y, z, r] = path[j];
            g.oval(x, y, z + 0.89 * r, r * 0.463, cream, 0, 1);
          }
        });
      }
  });
  const head = long ? 1.799 : 1.909;
  a.group(21, () => {
    g.oval(0, head, 0.312, [0.549, 0.517, 0.571], skin, 0, enamel);
    mirror((s) => {
      g.oval(s * 0.408, head + 0.161, 0.571, 0.169, amber);
      a.eye(s * 0.436, head + 0.199, 0.686, 0.149, "fierce");
    });
    if (!long) snout(a, [0, 1.894, 0.444], 0.451, 0.839, 0.199, skin);
    a.crest(0, head + 0.467, 0.348, 0.263);
  });
  if (long) {
    const upper = a.star === 1 ? 0x97b438 : a.shade;
    const p = (t: number, d = 0): Knot => [
      0,
      1.683 - 1.413 * t - 0.51 * d,
      0.502 + 0.796 * t - 0.858 * d,
      0.364 - 0.157 * t,
    ];
    g.tube(cream, [p(0.036, 0.216), p(0.5, 0.216), p(0.966, 0.216)]);
    g.oval(...p(0.966, 0.216), cream);
    g.tube(upper, [p(0), p(0.5), p(1)], enamel);
    for (let i = 0; i < 8; i++) {
      const [, y, z, r] = p((i + 0.537) / 8);
      mirror((s) => {
        g.tube(snow, [
          [s * r * 0.958, y, z, 0.081],
          [s * (r + 0.011), y - 0.122, z - 0.176, 0.001],
        ]);
        if (i % 2 === 0)
          g.oval(
            s * r * 0.497,
            y + 0.427 * r,
            z + 0.745 * r,
            0.073,
            a.star === 1 ? 0x79952d : a.trim,
          );
      });
    }
    g.oval(0, 0.246, 1.287, [0.226, 0.198, 0.239], upper);
    mirror((s) => g.oval(s * 0.103, 0.313, 1.492, 0.053, ink));
  }
}
function rope(a: Studio) {
  const { g } = a;
  const x = 0.189,
    y = 0.267,
    z = 1.198;
  g.oval(x, y, z, 0.27, 0xeb456c);
  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.197,
      r = 0.272 * cos(angle),
      offset = 0.265 * sin(angle);
    g.tube(
      0xff90ab,
      Array.from(
        { length: 9 },
        (_, j): Knot => [
          x + offset * 0.78 + r * 0.621 * sin(j * 0.682),
          y + offset * 0.621 - r * 0.786 * sin(j * 0.682),
          z + r * cos(j * 0.682),
          0.014,
        ],
      ),
      1,
    );
  }
  g.tube(0xeb456c, [
    [0.123, 0.213, 1.151, 0.022],
    [-0.089, 0.094, 1.353, 0.022],
    [-0.441, 0.049, 1.407, 0.022],
    [-0.591, 0.029, 0.97, 0.016],
  ]);
}
function tabby(a: Studio) {
  const { g, skin, shade, slot } = a;
  const long = slot === 53;
  const h = long ? 0.919 : 1.528,
    z = long ? 0.628 : 0.091;
  if (long) {
    g.oval(0, 0.744, -0.196, [0.631, 0.479, 0.909], skin, 0, a.enamel);
    mirror((s) => {
      for (let j = 0; j < 3; j++) {
        const z = -0.566 + 0.293 * j;
        g.tube(shade, [
          [0.06 * s, 1.159, z, 0.067],
          [0.371 * s, 1.112, z + 0.036, 0.074],
          [0.55 * s, 0.94, z + 0.094, 0.052],
          [0.606 * s, 0.719, z + 0.035, 0.003],
        ]);
      }
      for (const z of [-0.612, 0.469]) {
        g.oval(s * 0.496, 0.419, z, [0.209, 0.349, 0.272], skin, s * 0.252);
        g.oval(s * 0.561, 0.168, z + 0.121, [0.203, 0.152, 0.234], snow);
      }
    });
    a.group(24, () => {
      const curve: Knot[] = [
        [0, 0.779, -0.695, 0.279],
        [0.47, 1.132, -1.071, 0.196],
        [0.837, 1.549, -0.789, 0.168],
        [0.492, 1.9, -0.61, 0.169],
        [-0.034, 1.884, -0.438, 0.116],
        [-0.433, 1.699, -0.354, 0.061],
        [-0.571, 1.466, -0.251, 0.001],
      ];
      g.tube(a.star === 1 ? 0x9cac36 : shade, curve);
      for (let i = 1; i <= 5; i++) {
        const [x, y, z, r] = curve[i];
        g.tube(a.star === 1 ? 0x517126 : a.trim, [
          [x, y + r * 0.81, z, 0.089],
          [x, y + r + 0.169, z - 0.071, 0.003],
        ]);
      }
    });
  } else {
    tentacles(a, skin);
    a.group(27, () => rope(a));
  }
  a.group(21, () => {
    g.oval(0, h, z, [0.655, 0.607, 0.58], skin, 0, a.enamel);
    g.oval(0, h - 0.236, z + 0.278, [0.548, 0.347, 0.341], cream);
    catEars(a, h + 0.341, z + 0.095, 1.173, skin);
    mirror((s) => {
      a.eye(
        0.325 * s,
        h + 0.071,
        z + 0.496,
        0.162,
        long ? "fierce" : "bright",
        amber,
      );
      for (let i = 1; i <= 2; i++)
        g.tube(
          shade,
          [
            [s * (0.274 + 0.008 * i), h + 0.482, z + 0.071 * i, 0.065],
            [s * 0.283, h + 0.296, z + 0.317 * i * 0.561, 0.026],
            [s * 0.31, h + 0.254, z + 0.374, 0.001],
          ],
          1,
        );
      for (let i = 0; i < 2; i++)
        g.tube(
          shade,
          [
            [s * 0.63, h + 0.013 - i * 0.131, z, 0.063],
            [s * 0.582, h - 0.09 * i, z + 0.204, 0.064],
            [s * 0.451, h - 0.149 * i, z + 0.367, 0.003],
          ],
          1,
        );
    });
    g.tube(
      shade,
      [
        [0, h + 0.587, z + 0.029, 0.098],
        [0, h + 0.485, z + 0.317, 0.091],
        [0, h + 0.216, z + 0.545, 0.003],
      ],
      1,
    );
    if (long)
      snout(
        a,
        [0, h - 0.273, z + 0.361],
        0.389,
        0.621,
        0.08,
        a.star === 1 ? 0x98af39 : shade,
      );
    else {
      a.mouth(0, h - 0.238, z + 0.609, 0.114);
      g.oval(0, h - 0.088, z + 0.633, [0.062, 0.041, 0.026], pink);
    }
    whiskers(a, h - 0.113, z + 0.493, 1.133);
    a.crest(0, h + 0.559, z + 0.063, 0.286);
  });
}
function bunny(a: Studio) {
  const { slot, g, skin, shade } = a;
  const long = slot === 55;
  const h = long ? 1.029 : 1.171;
  if (long) {
    g.oval(0, 0.756, -0.175, [0.624, 0.486, 0.916], skin);
    g.oval(0, 0.693, 0.226, [0.558, 0.451, 0.513], cream);
    mirror((s) => {
      g.oval(s * 0.556, 0.414, 0.03, [0.307, 0.367, 0.374], skin);
      pad(a, s * 0.596, 0.371, 0.383, 0.289, snow);
    });
  } else tentacles(a, skin, 0.871, 0.789);
  pom(a, 0.515, 0.9, -0.862, 0.309);
  const z = long ? 0.499 : 0.034;
  g.oval(0, h, z, [0.612, 0.581, 0.574], skin, 0, a.enamel);
  mirror((s) => {
    a.eye(0.321 * s, h + (long ? 0.166 : 0.086), z + 0.513, 0.153, "bright");
    if (!long)
      g.oval(
        0.391 * s,
        h - 0.094,
        z + 0.49,
        [0.096, 0.054, 0.042],
        shade,
        s * 0.34,
        1,
      );
    a.group(23, () => {
      const path = (dz: number, r: number): Knot[] => [
        [0.232 * s, h + 0.25, z + 0.014 + dz, 0.096 * r],
        [0.273 * s, h + 0.651, z - 0.049 + dz, 0.166 * r],
        [0.48 * s, h + 1.106, z - 0.193 + dz, 0.21 * r],
        [0.564 * s, h + 1.418, z - 0.348 + dz, 0.003],
      ];
      g.tube(long ? snow : skin, path(0, 1));
      g.tube(pink, path(0.091, 0.649), 1);
      if (a.star >= 4)
        g.ring([s * 0.411, h + 0.956, z - 0.153], 0.206, 0.024, a.trim, [
          -s * 0.412,
          1,
          0.32,
        ]);
      if (a.star === 5) g.gem(0.539 * s, h + 0.911, z + 0.018, 0.107, a.trim);
      if (!long)
        for (let j = 0; j < 4; j++)
          g.oval(
            s * (0.179 + 0.047 * j),
            h + 0.671 + j * 0.133,
            z + 0.054 - 0.052 * j,
            0.046,
            snow,
            0,
            1,
          );
    });
  });
  if (long) {
    snout(a, [0, h - 0.221, 0.684], 0.425, 0.736, 0.115, skin);
    a.group(27, () => {
      g.tube(0xff751b, [
        [-0.811, h - 0.186, 1.219, 0.131],
        [-0.516, h - 0.192, 1.194, 0.12],
        [0.148, h - 0.221, 1.172, 0.001],
      ]);
      for (let j = -1; j <= 1; j++)
        g.tube(0x5c9d25, [
          [-0.749, h - 0.191, 1.219, 0.04],
          [-0.967, h - 0.19 + j * 0.079, 1.249, 0.059],
          [-1.119, h - 0.238 + j * 0.149, 1.226, 0.002],
        ]);
    });
  } else {
    a.mouth(0, h - 0.127, z + 0.567, 0.157);
    for (let i = 0; i < 3; i++)
      g.oval(
        0.531,
        h + 0.27 - i * 0.116,
        0.176 + 0.061 * i,
        0.051,
        blush,
        0,
        1,
      );
  }
  a.crest(0, h + 0.531, z + 0.113, 0.347);
}
export function hybrid(a: Studio) {
  const { g, slot, skin } = a;
  switch (slot) {
    case 49:
      tentacles(a, skin, 1.039, 1.013);
      a.group(21, () => {
        g.oval(0, 1.442, 0, [0.571, 0.589, 0.664], skin);
        g.oval(0, 1.173, 0.227, [0.443, 0.478, 0.415], cream);
        snout(a, [0, 1.46, 0.302], 0.509, 1.05, 0.181, skin);
        mirror((s) => {
          g.oval(s * 0.408, 1.791, 0.276, 0.201, amber);
          a.eye(s * 0.43, 1.812, 0.414, 0.151, "fierce");
        });
        for (let i = 0; i < 5; i++)
          g.tube(a.shade, [
            [0, 1.983 - 0.101 * i, -0.176 - i * 0.097, 0.116],
            [0, 2.158 - 0.117 * i, -0.31 - i * 0.094, 0.002],
          ]);
        a.crest(0, 1.963, 0.129, 0.342);
      });
      break;
    case 57:
      tentacles(a, a.star === 1 ? deep : a.shade);
      a.group(21, () => pandaFace(a, 1.509, 0.036, 1.034));
      a.group(23, () => bamboo(a, -0.913, 1.107, 0.356, 0.991, -0.312));
      break;
    case 52:
    case 58:
      rex(a);
      break;
    case 53:
    case 59:
      tabby(a);
      break;
    case 55:
    case 61:
      bunny(a);
      break;
  }
}
