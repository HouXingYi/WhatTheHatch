import {
  type Studio,
  type V,
  type Knot,
  mirror,
  sin,
  cos,
  turn,
  ink,
  snow,
  cream,
  sky,
  amber,
  cocoa,
  deep,
  blush,
  chocolate,
  pom,
  bamboo,
  catEars,
  whiskers,
} from "./studio";
import {
  bolt,
  parasol,
  screen,
  dial,
  bell,
  drop,
  spout,
  cherry,
  scoop,
} from "./props";
import { snout } from "./croc";

function fluke(a: Studio, y: number, c: number) {
  const { g, slot, star } = a;
  const high = slot === 14;
  const h = y + (high ? 0.678 : 0.481),
    z = high ? -0.615 : -1.108;
  g.tube(
    a.skin,
    [
      [0, y + 0.083, -0.192, 0.501],
      [0, y - 0.034, -0.533, 0.382],
      [0, y + 0.053, z, 0.202],
      [0, h - 0.166, z - 0.113, 0.112],
      [0, h + 0.072, z - 0.139, 0.119],
    ],
    a.enamel,
  );
  g.oval(0, h, z - 0.141, 0.128, a.skin, 0, a.enamel);
  if (high) {
    g.tube(a.skin, [
      [0, h - 0.104, z - 0.141, 0.127],
      [0, h + 0.258, z - 0.011, 0.098],
      [0, h + 0.974, z + 0.062, 0.059],
    ]);
    parasol(a, 0, h + 0.486, z + 0.062, 1.211, a.skin);
    return;
  }
  if (slot === 66) {
    pom(a, 0, h, z - 0.14, 0.251);
    return;
  }
  // The two wingtips curl away from a single flexible peduncle.
  mirror((s) => {
    const patch = (u: number, v: number): V => {
      const r = 0.216 * sin(Math.PI * v) ** 0.624;
      const dx = v * 0.647,
        dy = 0.486 * v + 0.024 * sin(v * turn);
      return [
        s * (dx - r * sin(u * turn) * 0.38),
        h + dy + r * sin(u * turn) * 0.892,
        z - 0.186 + 0.791 * r * cos(u * turn) + v * 0.071,
      ];
    };
    g.surface(
      g.draft ? 8 : 14,
      g.draft ? 8 : 12,
      patch,
      c,
      slot === 17 ? 2 : a.enamel,
      s === 1,
    );
    if (slot === 16) {
      for (let j = 1; j < 5; j++)
        for (const sign of [-1, 1]) {
          g.tube(
            cream,
            Array.from({ length: 6 }, (_, i): Knot => {
              const v = 0.174 * j + sign * 0.13 * (i / 5 - 0.5);
              return [...patch(i / 12 - 0.218, v), 0.011];
            }),
            1,
          );
        }
    }
    if (slot === 17 || star >= 3)
      g.tube(
        a.trim,
        Array.from(
          { length: 8 },
          (_, i): Knot => [...patch(0.228, i / 8), 0.019],
        ),
        2,
      );
    if (star >= 4) g.gem(s * 0.305, h + 0.215, z - 0.01, 0.112, a.trim);
    if (star === 5) {
      g.plume(
        a.trim,
        0.083,
        [s * 0.061, h + 0.019, z - 0.111],
        [s * 0.295, h + 0.053, z - 0.138],
        [s * 0.507, h + 0.069, z - 0.126],
        [s * 0.804, h + 0.424, z - 0.179],
        2,
      );
      g.plume(
        a.shade,
        0.11,
        [s * 0.056, h + 0.024, z - 0.13],
        [s * 0.141, h + 0.277, z - 0.187],
        [s * 0.436, h + 0.536, z - 0.21],
        [s * 0.541, h + 0.723, z - 0.127],
        a.enamel,
      );
    }
  });
}
function inkTails(a: Studio, y: number) {
  const { g, skin, enamel } = a;
  mirror((s) => {
    for (let i = 0; i < 4; i++) {
      const h = y + 0.134 * i - 0.142;
      const f = s * (0.245 + 0.177 * (3 - i));
      const path: Knot[] = [
        [0, y, -0.42, 0.278],
        [f * 0.752, h, -0.72, 0.196],
        [f, h + 0.063, -1.143, 0.128],
        [f + 0.168 * s, h + 0.309, -1.327, 0.087],
        [f + 0.218 * s, h + 0.476, -1.179, 0.061],
        [f + 0.141 * s, h + 0.326, -1.056, 0.009],
      ];
      g.tube(skin, path, enamel);
      for (const j of [2, 3, 4]) {
        const [x, y, z, r] = path[j];
        g.oval(x + s * r * 0.891, y, z + 0.029, 0.55 * r, blush, 0, 1);
      }
    }
  });
}
function fins(a: Studio, y: number) {
  const { g, skin, slot, star, trim } = a;
  mirror((s) => {
    const x = 0.852 * s;
    const tilt = slot === 63 ? 0.981 : 0.755;
    g.oval(x, y - 0.272, 0.398, [0.18, 0.447, 0.297], skin, s * tilt, a.enamel);
    if (slot === 17) bolt(a, s * 0.866, y - 0.397, 0.687, 0.269, trim);
    if ([66, 62, 50, 64].includes(slot))
      g.oval(
        s * 0.983,
        y - 0.431,
        0.352,
        [0.161, 0.229, 0.242],
        snow,
        s * tilt,
        0.01,
      );
    if (star >= 2) a.jewel(s * 0.955, y - 0.311, 0.591, 0.123, s);
    if (star >= 4) {
      g.tube(
        trim,
        [
          [s * 0.746, y - 0.153, 0.687, 0.021],
          [s * 0.858, y - 0.245, 0.694, 0.024],
          [s * 1.016, y - 0.419, 0.638, 0.024],
          [s * 1.121, y - 0.537, 0.566, 0.011],
        ],
        2,
      );
      if (star === 5)
        for (let j = 0; j < 3; j++) {
          const x = 0.915 - 0.076 * j,
            h = y - 0.393 + j * 0.079;
          g.plume(
            j === 1 ? trim : a.shade,
            0.124,
            [s * x, h, 0.393],
            [s * (x + 0.203), h - 0.095, 0.267],
            [s * (x + 0.349), h - 0.118, 0.169],
            [s * (x + 0.456), h - 0.011, 0.032],
            j === 1 ? 2 : a.enamel,
          );
        }
    }
  });
}
function blubber(a: Studio, y: number) {
  const { g, skin, enamel, slot } = a;
  const led = slot === 13,
    rex = slot === 63;
  const r = rex ? 0.617 : 0.711;
  const gap = led
    ? 0.434
    : rex
      ? 0.34
      : slot === 16
        ? 0.269
        : [14, 56, 66].includes(slot)
          ? 0.319
          : 0;
  // Displace both surface boundaries along the same curve to open the mouth.
  // The wall recedes towards the throat, keeping a continuous silhouette.
  const lip = (theta: number) =>
    Math.max(0, (cos(theta) - 0.65) / 0.35) ** 0.69;
  const back = (u: number, v: number, under: boolean): V => {
    const theta = turn * u;
    const lat = (under ? -v : v) * Math.PI * 0.5;
    const radius = cos(lat);
    const taper = 1 + 0.127 * cos(theta) * radius;
    const jaw = gap * lip(theta);
    const up = under ? -1 : 1;
    const smile = 0.081 * cos(3 * theta) * radius ** 6;
    return [
      0.767 * radius * sin(theta) * taper,
      y + r * sin(lat) + smile + up * jaw * radius ** 3,
      0.271 +
        (slot === 50 && cos(theta) > 0 ? 0.705 : 0.996) * radius * cos(theta) +
        jaw * radius ** 4 * 0.27,
    ];
  };
  for (const under of [false, true])
    g.surface(
      g.draft ? 32 : 56,
      g.draft ? 8 : 15,
      (u, v) => back(u, v, under),
      under ? snow : skin,
      under ? 0 : enamel,
      under,
    );
  const pleats = slot === 16 ? 0xd59380 : 0xad91be;
  for (let i = -5; i <= 5; i++)
    g.tube(
      pleats,
      Array.from({ length: 7 }, (_, j): Knot => {
        const [x, h, z] = back(
          i * 0.039 + (0.024 * j) / 6,
          0.023 + j * 0.124,
          true,
        );
        return [x, h, z, 0.008 + 0.005 * sin((Math.PI * j) / 6)];
      }),
      1,
    );
  if (gap) {
    g.surface(
      g.draft ? 16 : 29,
      6,
      (u, v) => {
        const t = (u - 0.5) * 0.286;
        const [x, h, z] = back(t, 0, true);
        return [
          x,
          h + v * 2 * gap * lip(t * turn),
          z - 0.37 * gap * sin(v * Math.PI) * lip(t * turn),
        ];
      },
      led ? ink : 0x69243e,
    );
    const lipline = (t: number, under: boolean, r: number): Knot => [
      ...back(t, 0, under),
      r,
    ];
    for (const under of [false, true])
      g.tube(
        under ? cream : a.shade,
        Array.from({ length: 15 }, (_, i) =>
          lipline((i - 7) * 0.02, under, 0.026),
        ),
      );
    if (led) screen(a, 0, y + 0.066, 1.205, 0.363);
    else {
      g.oval(0, y - 0.454 * gap, 1.249, [0.343, 0.346 * gap, 0.131], blush);
      if (rex)
        for (const side of [-1, 1])
          for (let j = -3; j <= 3; j++) {
            const [x, h, z] = back(j * 0.031, 0, side === -1);
            g.tube(snow, [
              [x, h, z, 0.066],
              [x, h - 0.153 * side, z - 0.03, 0.001],
            ]);
          }
    }
  }
  if (slot === 50) {
    const plate = a.star === 1 ? 0x9cbb37 : a.shade;
    snout(a, [0, y + 0.148, 0.598], 0.674, 0.944, 0.206, plate);
    for (let i = 0; i < 6; i++) {
      const z = 0.389 - i * 0.283,
        h = y + 0.644 - i * i * 0.022;
      g.oval(
        0,
        h,
        z,
        [0.401 - i * 0.043, 0.113, 0.269],
        plate,
        0,
        a.enamel,
        0.74,
      );
      g.tube(a.star >= 4 ? a.trim : 0x588534, [
        [0, h, z, 0.131],
        [0, h + 0.251, z - 0.123, 0],
      ]);
    }
  }
  const sleeping = slot === 18 || slot === 64;
  if (slot !== 62)
    mirror((s) => {
      const [x, h, z] = back(s * (gap ? 0.159 : 0.116), 0.197, false);
      if (slot === 50) {
        g.oval(
          s * 0.574,
          y + 0.442,
          0.683,
          [0.198, 0.191, 0.175],
          a.star === 1 ? 0xb5c735 : a.shade,
        );
        a.eye(s * 0.616, y + 0.513, 0.819, 0.15, "fierce");
      } else {
        a.eye(
          x,
          h,
          z,
          sleeping ? 0.158 : 0.126,
          sleeping ? "sleep" : slot === 17 ? "fierce" : "bright",
          slot === 17 ? amber : a.shade,
        );
        if (sleeping || slot === 66)
          g.oval(
            x + s * 0.079,
            h - 0.097,
            z - 0.071,
            [0.051, 0.036, 0.064],
            blush,
            s * 0.27,
            1,
          );
      }
      if (!g.draft && slot !== 50 && slot !== 16 && slot !== 17) {
        for (let i = 0; i < 3; i++) {
          const [sx, sy, sz] = back(
            s * (0.175 + 0.019 * i),
            0.237 + i * 0.033,
            false,
          );
          g.oval(
            sx,
            sy,
            sz,
            [0.038, 0.034 + i * 0.005, 0.056],
            a.shade,
            -s * 0.189,
            1,
          );
        }
      }
    });
  if (slot === 17)
    mirror((s) => {
      const lightning = [0.165, 0.198, 0.232, 0.219, 0.258, 0.286];
      g.tube(
        a.trim,
        lightning.map(
          (u, i): Knot => [
            ...back(s * u, [0.108, 0.293, 0.22, 0.396, 0.363, 0.517][i], false),
            i === 5 ? 0.003 : 0.031,
          ],
        ),
        1,
      );
    });
  if (a.star >= 2)
    mirror((s) => a.jewel(s * 0.563, y + 0.468, 0.627, 0.133, s));
}
function legs(a: Studio) {
  const { g } = a;
  mirror((s) => {
    const x = 0.472 * s;
    const z = -s * 0.294 + 0.049;
    g.tube(0xf7c278, [
      [s * 0.402, 1.17, z - 0.132, 0.193],
      [x, 0.981, z, 0.218],
      [x, 0.793, z + 0.227, 0.204],
      [x, 0.523, z - 0.107, 0.15],
      [x, 0.147, z, 0.132],
    ]);
    g.oval(x, 0.172, z + 0.062, [0.262, 0.154, 0.307], 0xffd296);
    for (let i = -1; i <= 1; i++)
      g.tube(cocoa, [
        [x + 0.114 * i, 0.172, z + 0.238, 0.071],
        [x + 0.144 * i, 0.132, z + 0.382, 0.053],
        [x + i * 0.168, 0.052, z + 0.461, 0.004],
      ]);
    for (let i = 0; i < 3; i++)
      g.oval(
        x,
        0.317 + i * 0.105,
        z - 0.06,
        [0.172, 0.033, 0.143],
        0xcf8e5a,
        0,
        1,
      );
  });
}
function tinyWhale(a: Studio, y: number) {
  const { g } = a;
  g.tube(sky, [
    [0, y, 0, 0.051],
    [0, y + 0.254, -0.011, 0.043],
    [-0.093, y + 0.508, 0.029, 0.061],
  ]);
  g.oval(-0.168, y + 0.653, 0.041, [0.344, 0.232, 0.251], snow);
  g.tube(snow, [
    [-0.09, y + 0.617, 0.071, 0.14],
    [0.203, y + 0.651, -0.008, 0.072],
    [0.306, y + 0.867, -0.057, 0.051],
  ]);
  mirror((s) =>
    g.oval(
      0.316 + 0.084 * s,
      y + 0.914,
      -0.048,
      [0.076, 0.149, 0.095],
      snow,
      -s * 0.773,
    ),
  );
  a.eye(-0.197, y + 0.702, 0.287, 0.055, "closed");
  for (let i = 0; i < 4; i++)
    drop(a, 0.279 * cos(i * 2.71), y + 0.1 + i * 0.118, 0.132, 0.039);
}
function decorations(a: Studio, y: number) {
  const { slot, g, trim } = a;
  switch (slot) {
    case 13:
      a.group(22, () => {
        for (let j = 0; j < 3; j++)
          g.tube(
            sky,
            Array.from({ length: 8 }, (_, i): Knot => {
              const t = (i - 3.5) / 4,
                r = 0.107 + 0.177 * j;
              return [r * sin(t), y + 0.674 + r * cos(t), 0.282, 0.049];
            }),
            2,
          );
        drop(a, 0, y + 0.669, 0.276, 0.056);
      });
      break;
    case 15:
      a.group(34, () => {
        spout(a, 0, y + 0.617, 0.199, 0.67);
        mirror((s) => bell(a, 0.512 * s, y + 1.257, 0.071, 0.198, 0.832 * s));
      });
      mirror((s) => dial(a, s * 0.729, y + 0.13, -0.031, 0.371, false, s));
      break;
    case 16:
      scoop(a, 0, y + 0.679, 0.324, 0.395, chocolate);
      scoop(a, 0, y + 0.957, 0.35, 0.251, snow, false);
      cherry(a, 0, y + 1.221, 0.383, 0.135);
      mirror((s) => {
        for (let i = 0; i < 5; i++) {
          const t = i * 0.553;
          g.oval(
            s * 0.604 * sin(t + 0.277),
            y + 0.391 + 0.073 * sin(i * 3.71),
            0.281 + 0.858 * cos(t + 0.277),
            0.053,
            chocolate,
            0,
            0,
            0.58,
          );
        }
      });
      break;
    case 17:
      a.group(34, () => {
        bolt(a, 0, y + 0.581, 0.224, 0.892, 0xffd513);
        mirror((s) => bolt(a, s * 0.366, y + 0.726, 0.133, 0.508, trim));
      });
      mirror((s) => {
        bolt(a, 0.763 * s, y - 0.034, 0.116, 0.379, trim, s);
      });
      break;
    case 18:
      a.group(34, () => tinyWhale(a, y + 0.552));
      for (let i = 0; i < 9; i++)
        pom(
          a,
          0.671 * sin((i * turn) / 9),
          0.274,
          0.223 + 0.793 * cos((i * turn) / 9),
          0.239 + 0.043 * cos(i * 7),
        );
      break;
    case 50:
      a.group(34, () => spout(a, 0, y + 0.713, -0.16, 0.501));
      break;
    case 56:
      a.group(34, () => spout(a, 0, y + 0.622, 0.172, 0.632, 0x543367));
      break;
    case 62:
      g.oval(0, y + 0.329, 0.794, [0.639, 0.528, 0.534], snow);
      mirror((s) => {
        g.oval(s * 0.509, y + 0.669, 0.721, 0.213, deep);
        g.oval(
          s * 0.252,
          y + 0.411,
          1.273,
          [0.143, 0.19, 0.076],
          deep,
          s * 0.587,
        );
        a.eye(s * 0.232, y + 0.424, 1.34, 0.091);
      });
      g.oval(0, y + 0.337, 1.345, [0.074, 0.046, 0.04], ink);
      a.mouth(0, y + 0.225, 1.332, 0.117);
      a.group(34, () => {
        bamboo(a, 0, y + 1.086, 0.101, 1.05, 0.21);
        for (let i = 0; i < 5; i++)
          drop(a, 0.328 * sin(i * 2.33), y + 0.729 + i * 0.103, 0.139, 0.048);
      });
      break;
    case 64:
      catEars(a, y + 0.5, 0.544, 1, amber);
      whiskers(a, y + 0.041, 1.157, 1.031, snow);
      mirror((s) => {
        g.oval(s * 0.31, 0.196, 0.939, [0.271, 0.172, 0.257], a.skin);
        g.oval(s * 0.262, 0.164, 1.133, [0.217, 0.135, 0.111], cream);
        for (let j = 0; j < 3; j++) {
          const z = 0.441 - j * 0.276;
          g.tube(
            amber,
            [
              [0, y + 0.696 - j * 0.016, z, 0.085],
              [s * 0.352, y + 0.645 - j * 0.023, z, 0.099],
              [s * 0.591, y + 0.427 - j * 0.023, z, 0.004],
            ],
            1,
          );
        }
      });
      break;
    case 66:
      a.group(23, () =>
        mirror((s) => {
          g.tube(snow, [
            [s * 0.266, y + 0.47, 0.331, 0.11],
            [s * 0.457, y + 0.961, 0.186, 0.138],
            [s * 0.691, y + 1.288, -0.227, 0.166],
            [s * 0.748, y + 1.321, -0.391, 0.017],
            [s * 0.748, y + 1.322, -0.394, 0.001],
          ]);
          g.tube(
            blush,
            [
              [s * 0.343, y + 0.656, 0.42, 0.003],
              [s * 0.476, y + 1.023, 0.277, 0.065],
              [s * 0.66, y + 1.366, -0.137, 0.085],
              [s * 0.723, y + 1.353, -0.312, 0.001],
            ],
            1,
          );
        }),
      );
      break;
  }
  a.crest(0, y + 0.619, 0.622, 0.309);
}
export function whale(a: Studio) {
  const { slot, skin } = a;
  const y =
    slot === 63 ? 1.34 : slot === 64 ? 0.831 : slot === 14 ? 0.841 : 0.873;
  if (slot === 63) a.group(41, () => legs(a));
  blubber(a, y);
  decorations(a, y);
  a.group(23, () => fins(a, y));
  a.group(slot === 14 ? 9 : 24, () => {
    if (slot === 56) inkTails(a, y);
    else fluke(a, y, slot === 16 || slot === 17 || slot === 64 ? amber : skin);
  });
}
