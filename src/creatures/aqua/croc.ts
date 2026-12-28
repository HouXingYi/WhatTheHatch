import {
  type Studio,
  type V,
  type Knot,
  mirror,
  cos,
  sin,
  turn,
  ink,
  cream,
  snow,
  sky,
  amber,
  pom,
} from "./studio";
import { parasol, drop, dial, wafer, scoop, cone, bolt, bell } from "./props";

// Arched, rounded snouts use the same curve for the gums and both rows of teeth.
export function snout(
  a: Studio,
  base: V,
  w: number,
  d: number,
  gap: number,
  color: number,
  chin = cream,
) {
  const { slot, g, star, enamel } = a;
  const [x, y, z] = base;
  const electric = slot === 5,
    waffle = slot === 4,
    cloud = slot === 6;
  const radius = (t: number) => Math.sign(t) * Math.abs(t) ** 0.75;
  const point = (u: number, h: number, part: number, rad: number): V => {
    const l = sin(u * turn),
      b = cos(u * turn),
      v = (radius(b) + 1) * 0.5;
    return [
      x + w * radius(l) * rad * (1 - 0.192 * v),
      y +
        w * (h + 0.089 * cos(2.4 * turn * v) + 0.094 * v) +
        part * gap * (0.19 + 0.81 * v),
      z + (0.485 + 0.519 * radius(b) * rad) * d,
    ];
  };
  for (const s of [1, -1]) {
    const edge = (u: number, v: number): V => {
      const angle = (v - 0.5) * Math.PI,
        shape = Math.sign(sin(angle)) * Math.abs(sin(angle)) ** 0.655;
      return point(
        u,
        s * 0.189 + shape * (s > 0 ? 0.278 : 0.206),
        s,
        cos(angle) ** 0.64,
      );
    };
    g.surface(
      g.draft ? 22 : 42,
      g.draft ? 8 : 16,
      edge,
      s > 0 ? color : chin,
      enamel,
    );
    if (waffle) {
      wafer(
        a,
        y + s * (0.79 * gap - 0.025),
        z + d * 0.562,
        w * 0.889,
        0.054,
        d * 0.507,
      );
      continue;
    }
    g.surface(
      g.draft ? 20 : 38,
      6,
      (u, v) => point(u, -s * 0.05 + s * v * 0.069, s, 0.94 * (1 - v)),
      electric ? amber : 0x702333,
      1,
      s === -1,
    );
    for (let i = -5; i <= 5; i++) {
      const angle = (i + (s < 0 ? 0.33 : 0)) * 0.048;
      if (s < 0 && Math.abs(i) < 2 && !electric) continue;
      const base = point(angle, s * 0.063, s, 0.947),
        tip = point(
          angle,
          -s * (electric ? 0.344 : 0.292 - 0.061 * (Math.abs(i) % 2)),
          s,
          0.989,
        );
      g.tube(
        electric ? 0xffed32 : snow,
        [
          [...base, (electric ? 0.143 : 0.099) * w],
          [...tip, 0.003],
        ],
        electric ? 4 : 0,
      );
    }
    if (cloud)
      for (let i = -6; i <= 6; i++)
        g.oval(...point(i * 0.047, s * 0.128, s, 0.984), w * 0.162, snow);
  }
  mirror((s) => {
    const nostril = point(0.046 * s, 0.358, 1, 0.865);
    g.oval(...nostril, [0.174 * w, 0.191 * w, 0.191 * w], color);
    const [nx, ny, nz] = nostril;
    g.oval(
      nx + s * 0.043 * w,
      ny + w * 0.119,
      nz + 0.118 * w,
      [0.084 * w, 0.071 * w, 0.076 * w],
      ink,
      s * 0.117,
      1,
    );
    if (star > 1)
      a.jewel(
        x + s * w * 0.723,
        y + gap + 0.291 * w,
        z + 0.541 * d,
        0.142 * w,
        s,
      );
  });
  if (gap > 0.1) {
    g.oval(x, y, z + 0.175 * d, [w * 0.827, gap * 0.95, d * 0.245], 0x621c2f);
    g.oval(
      x,
      y - 0.511 * gap,
      z + d * 0.517,
      [w * 0.533, w * 0.095, d * 0.326],
      0xff6571,
    );
  }
}
function tail(a: Studio) {
  const { g, skin, slot, shade } = a;
  const hooked = slot === 2,
    closed = slot === 6;
  a.group(24, () => {
    const points: Knot[] = [
      [0, 0.568, -0.617, 0.411],
      [0.372, 0.518, -1.011, 0.341],
      [0.811, 0.636, -1.203, 0.219],
      [1.074, 0.828, -1.142, 0.14],
      [1.147, 1.057, -1.066, 0.084],
      [1.024, 1.246, -1.03, 0.002],
    ];
    if (hooked)
      points.push(
        [0.879, 1.224, -1.023, 0.078],
        [0.871, 1.105, -1.01, 0.064],
        [0.968, 1.131, -1.055, 0.002],
      );
    if (hooked) points[5][3] = 0.076;
    g.tube(skin, points, a.enamel);
    if (!closed)
      for (let i = 0; i < 4; i++) {
        const [x, y, z, r] = points[i];
        if (a.star >= 4) {
          g.tube(
            a.trim,
            [
              [x, y + r * 0.915, z, 0.077],
              [x + 0.079, y + r + 0.106, z - 0.117, 0.067],
              [x + 0.177, y + r + 0.264, z - 0.246, 0.001],
            ],
            2,
          );
          if (a.star === 5)
            g.gem(x + 0.091, y + r * 0.629, z + 0.069, 0.102, a.trim);
        }
        g.plume(
          shade,
          0.156,
          [x, y + r * 0.7, z],
          [x + 0.044, y + r + 0.089, z - 0.056],
          [x + 0.074, y + r + 0.139, z - 0.149],
          [x + 0.132, y + r + 0.183, z - 0.2],
        );
      }
    if (slot === 5) bolt(a, 0.927, 0.906, -1.078, 1.15, 0xffda18, 1);
    if (closed) pom(a, 0.634, 0.682, -1.091, 0.271);
  });
}
function fourFeet(a: Studio) {
  const { g, slot, skin, enamel } = a;
  for (const z of [-0.621, 0.322])
    mirror((s) => {
      const x = 0.646 * s;
      g.oval(x, 0.361, z, [0.238, 0.332, 0.266], skin, s * 0.416, enamel);
      g.oval(
        x + s * 0.096,
        0.183,
        z + 0.079,
        [0.253, 0.166, 0.293],
        skin,
        0,
        enamel,
      );
      for (let i = -1; i <= 1; i++)
        g.tube(slot === 5 ? a.trim : snow, [
          [x + s * 0.097 + i * 0.122, 0.151, z + 0.264, 0.073],
          [
            x + s * 0.106 + i * 0.15,
            0.065,
            z + 0.466 - 0.034 * Math.abs(i),
            0.003,
          ],
        ]);
      if (slot === 5) bolt(a, x + s * 0.209, 0.264, z, 0.331, a.trim, s);
      if (a.star > 1) a.jewel(x + s * 0.112, 0.358, z + 0.228, 0.084, s);
    });
}
function clockMouth(a: Studio) {
  const { g, skin, enamel, trim } = a;
  mirror((s) => {
    g.oval(s * 0.616, 0.817, -0.24, [0.128, 0.326, 0.302], a.shade);
    dial(a, s * 0.739, 0.833, -0.241, 0.382, false, s);
  });
  a.group(21, () => {
    g.oval(0, 1.183, 0.315, [0.723, 0.627, 0.639], skin, 0, enamel);
    snout(a, [0, 1.115, 0.438], 0.616, 1.056, 0.258, skin);
    mirror((s) => {
      g.oval(s * 0.436, 1.632, 0.576, [0.277, 0.317, 0.261], skin);
      g.oval(s * 0.443, 1.674, 0.724, [0.223, 0.229, 0.157], 0xffe670);
      a.eye(s * 0.442, 1.655, 0.841, 0.179, "fierce", 0x8b3327);
      bell(a, s * 0.467, 1.991, 0.561, 0.297, s * 0.283);
      g.tube(
        trim,
        [
          [s * 0.464, 2.147, 0.504, 0.036],
          [s * 0.402, 2.371, 0.516, 0.043],
          [s * 0.227, 2.465, 0.483, 0.043],
          [0, 2.474, 0.47, 0.041],
        ],
        2,
      );
    });
    // A broken second hand clamped between both jaws.
    g.tube(
      trim,
      [
        [-0.694, 1.1, 1.261, 0.038],
        [0.132, 1.159, 1.275, 0.036],
        [0.865, 1.139, 1.282, 0.032],
      ],
      2,
    );
    g.ring([-0.778, 1.1, 1.26], 0.101, 0.032, trim);
    g.tube(
      trim,
      [
        [0.746, 1.139, 1.283, 0.103],
        [1.009, 1.139, 1.283, 0.001],
      ],
      2,
    );
    a.crest(0, 2.448, 0.475, 0.227);
  });
  a.group(3, () => {
    g.tube(ink, [
      [0, 1.68, 0.477, 0.036],
      [0, 2.073, 0.503, 0.032],
    ]);
    g.oval(0, 2.081, 0.509, [0.152, 0.109, 0.107], ink, 0, 2);
  });
}
export function croc(a: Studio) {
  const { g, skin, shade, slot, star, enamel, trim } = a;
  const big = slot === 3;
  g.oval(0, 0.651, -0.233, [0.726, 0.544, 0.91], skin, 0, enamel);
  g.oval(0, 0.427, -0.048, [0.651, 0.347, 0.757], slot === 5 ? amber : cream);
  fourFeet(a);
  tail(a);
  if (star === 5) {
    // Swept cheek plates form a trailing edge under the eye sockets.
    mirror((s) => {
      for (let j = 0; j < 3; j++) {
        const y = 0.968 + j * 0.102;
        g.plume(
          trim,
          0.091,
          [s * 0.539, y, 0.111],
          [s * 0.742, y + 0.092, 0.095],
          [s * 0.815, y + 0.169, -0.164],
          [s * (0.847 + j * 0.034), y + 0.246, -0.226],
          2,
        );
      }
    });
  }
  if (big) {
    clockMouth(a);
    return;
  }
  const eyes = slot === 5 || slot === 2 || slot === 6;
  a.group(21, () => {
    g.oval(0, 1.02, 0.347, [0.686, 0.568, 0.632], skin, 0, enamel);
    snout(
      a,
      [0, 0.981, 0.428],
      0.575,
      1.091,
      slot === 4 ? 0.196 : 0.234,
      skin,
      slot === 5 ? amber : cream,
    );
    mirror((s) => {
      g.oval(s * 0.465, 1.385, 0.591, [0.225, 0.271, 0.254], skin);
      if (eyes)
        g.oval(s * 0.463, 1.401, 0.722, [0.194, 0.192, 0.137], 0xffe469);
      a.eye(s * 0.47, 1.39, 0.817, 0.15, eyes ? "fierce" : "closed");
      if (star >= 2)
        g.oval(
          s * 0.628,
          1.195,
          0.615,
          [0.057, 0.054, 0.108],
          trim,
          s * 0.35,
          1,
        );
    });
    if (slot === 6)
      for (let i = -2; i <= 2; i++)
        drop(
          a,
          i * 0.206,
          0.275 + 0.096 * sin(i * 5),
          1.352 - 0.04 * i * i,
          0.071,
          sky,
        );
  });
  if (slot === 2) {
    a.group(21, () => {
      g.tube(
        amber,
        [
          [0, 0.853, -0.42, 0.054],
          [0, 2.466, -0.42, 0.049],
        ],
        2,
      );
      parasol(
        a,
        0,
        2.019,
        -0.42,
        1.105,
        star === 1 ? 0xa8d72b : shade,
        star === 5 ? trim : 0xffef9a,
      );
    });
  }
  if (slot === 4)
    a.group(28, () => {
      cone(a, 0.341, 1.444, -0.71, 0.267, 0.832);
      scoop(a, -0.332, 1.633, -0.408, 0.413, 0xffddaa);
      scoop(a, 0.335, 1.481, -0.21, 0.396, 0xff728c);
      scoop(a, -0.006, 1.67, 0.187, 0.368, 0x99efa6);
      scoop(a, 0.024, 1.997, -0.341, 0.289, snow);
    });
  if (slot === 5) {
    for (let j = 0; j < 4; j++) {
      const h = 0.998 + 0.123 * j,
        z = -0.828 + 0.241 * j;
      g.tube(
        trim,
        [
          [0, h - 0.235, z, 0.173],
          [0, h + 0.182, z - 0.091, 0.127],
          [0, h + 0.397, z - 0.232, 0.001],
        ],
        2,
      );
    }
    a.group(34, () => {
      bolt(a, 0, 1.098, -0.424, 1.105, 0xffd921);
      mirror((s) => bolt(a, s * 0.645, 1.7, -0.662, 0.679, 0xffdd23));
    });
  }
  if (slot === 6) {
    pom(a, 0.152, 1.273, -0.464, 0.232);
    for (let j = 0; j < 3; j++)
      drop(a, 0.42 + 0.092 * j, 1.186 - 0.109 * j, -0.184, 0.081, sky);
    a.group(34, () => {
      pom(a, -0.059, 1.778, -0.471, 0.404);
      mirror((s) => pom(a, s * 0.415, 1.645, -0.524, 0.257));
      for (let j = -2; j <= 2; j++)
        drop(a, 0.31 * j, 0.827 + 0.164 * sin(j), -0.435, 0.068);
    });
  }
  a.group(21, () => a.crest(0, 1.56, 0.596, 0.352));
}
