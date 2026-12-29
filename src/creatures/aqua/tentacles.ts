import {
  type Studio,
  type Knot,
  mirror,
  cos,
  sin,
  turn,
  ink,
  pink,
  snow,
  sky,
  cream,
  amber,
  blush,
  strawberry,
  gold,
  pom,
} from "./studio";
import { bell, dial, cone, drop, bolt } from "./props";

function suckers(a: Studio, path: Knot[], angle: number) {
  const { g, slot } = a;
  const dx = sin(angle),
    dz = cos(angle);
  for (let j = 2; j <= 7; j++) {
    if (g.draft && j % 2) continue;
    const [x, h, z, r] = path[j];
    const rise = j < 4 ? 0.212 : j < 6 ? 0.472 : -0.11;
    const kx = dx * 0.846,
      ky = rise,
      kz = dz * 0.801 + 0.127;
    const q = slot === 57 ? pink : cream;
    const radius = r * (j === 2 ? 0.367 : 0.498);
    g.oval(x + r * kx, h + r * ky, z + r * kz, radius, q, 0, 1);
    if (!g.draft) {
      g.oval(
        x + r * kx * 1.42,
        h + r * ky * 1.42,
        z + r * kz * 1.425,
        radius * 0.53,
        slot === 59 ? amber : blush,
        0,
        1,
      );
    }
  }
}
// The collar and the first two bends stay inside the mantle. Tip curls alternate in height.
export function tentacles(a: Studio, color: number, scale = 1, height = 0.942) {
  const { g, slot, star } = a;
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) * turn) / 8,
      side = i % 2 ? -1 : 1;
    const wire = slot === 7 && [0, 2, 5, 7].includes(i);
    const high = [2, 5].includes(i);
    const plug = slot === 11 && i >= 1 && i <= 6;
    const rain = slot === 12;
    const path = (d: number, y: number, sweep: number, r: number): Knot => [
      (d * sin(angle) + sweep * cos(angle)) * scale,
      y,
      (d * cos(angle) - sweep * sin(angle)) * scale,
      r * scale,
    ];
    a.group(plug ? 23 : 5 + (i % 3), () => {
      if (plug) {
        const bend =
          i === 1 || i === 6 ? 0.774 : i === 2 || i === 5 ? 1.447 : 2.194;
        const tip = path(i === 3 || i === 4 ? 1.164 : 1.236, bend, 0, 0.062);
        g.tube(color, [
          path(0.37, height, 0, 0.141),
          path(0.748, height - 0.117 + 0.073 * i, sin(i) * 0.14, 0.116),
          path(1.08, bend - 0.296, 0, 0.084),
          tip,
        ]);
        const [x, y, z] = tip;
        g.oval(x, y, z, [0.175, 0.181, 0.169], ink, 0, 0, 0.48);
        for (const dx of [-1, 1])
          g.tube(
            a.trim,
            [
              [x + 0.075 * dx, y + 0.122, z, 0.042],
              [x + 0.075 * dx, y + 0.293, z, 0.042],
            ],
            2,
          );
        if (!g.draft) g.oval(x, y, z + 0.168, [0.071, 0.022, 0.021], sky, 0, 4);
        if (star >= 4)
          g.ring([x, y + 0.057, z], 0.178, 0.019, a.trim, [0.0001, 1, 0]);
        if (star === 5) bolt(a, x, y - 0.084, z + 0.182, 0.172, a.trim);
        return;
      }
      if (rain) {
        const r = 0.878 + (i % 3) * 0.085;
        g.tube(
          star === 1 ? 0x62aaff : a.shade,
          [
            path(0.494, height + 0.16, 0, 0.122),
            path(0.669, height - 0.196, 0.102, 0.101),
            path(r, 0.578, -0.127, 0.036),
            path(r, 0.435, 0, 0.006),
          ],
          2,
        );
        const [x, y, z] = path(r, 0.19 + 0.086 * cos(i * 3), 0, 0.143);
        drop(a, x, y, z, 0.137, star === 1 ? sky : a.trim);
        return;
      }
      const wave = high ? 0.519 : i === 0 || i === 7 ? 0.047 : 0;
      const points: Knot[] = [
        path(0.261, height + 0.071, 0, 0.231),
        path(0.45, height - 0.187, 0, 0.207),
        path(0.586, 0.413 + wave, 0.041 * side, 0.171),
        path(0.768, 0.219 + wave, 0.048 * side, 0.151),
        path(0.97, 0.161 + wave, -0.052 * side, 0.143),
        path(1.142, 0.198 + wave, -0.148 * side, 0.119),
        path(1.226, 0.396 + wave, -0.212 * side, 0.103),
        path(1.142, 0.561 + wave, -0.122 * side, 0.077),
        path(1.025, 0.528 + wave, -0.087 * side, 0.052),
        path(1.046, 0.434 + wave, -0.068 * side, 0.003),
      ];
      if (wire) {
        g.tube(
          ink,
          points.map(([x, y, z, r]) => [x, y, z, r * 0.71]),
        );
        for (let j = 1; j < 8; j++) {
          const p = points[j],
            q = points[j + 1],
            r = p[3];
          const n = g.draft ? 1 : 3;
          for (let k = 0; k < n; k++) {
            const t = k / n;
            const x = p[0] * (1 - t) + q[0] * t,
              y = p[1] * (1 - t) + q[1] * t,
              z = p[2] * (1 - t) + q[2] * t;
            g.oval(
              x,
              y,
              z,
              [r * 0.826, r * 0.805, r * 0.871],
              k === 1 ? a.shade : color,
            );
          }
        }
      } else {
        g.tube(color, points, a.enamel);
        if (slot === 59)
          for (let j = 1; j < 7; j += 2) {
            const [x, y, z, r] = points[j],
              next = points[j + 1];
            g.tube(
              a.shade,
              [
                [x, y, z, r * 1.03],
                [
                  x * 0.721 + next[0] * 0.279,
                  y * 0.721 + next[1] * 0.279,
                  z * 0.721 + next[2] * 0.279,
                  r * 1.055,
                ],
              ],
              1,
            );
          }
        suckers(a, points, angle);
      }
      if (star >= 4) {
        const bands = star === 5 ? [2, 4, 5] : [4];
        for (const at of bands) {
          const [x, y, z, r] = points[at],
            next = points[at + 1];
          g.tube(
            a.trim,
            [
              [x, y, z, r * 1.092],
              [
                x * 0.727 + next[0] * 0.273,
                y * 0.727 + next[1] * 0.273,
                z * 0.727 + next[2] * 0.273,
                r * 1.077,
              ],
            ],
            2,
          );
        }
      }
      if (star >= 3 && !g.draft) {
        const [x, y, z] = points[6];
        g.gem(x, y + 0.026, z + 0.096 * scale, 0.073, a.trim);
      }
    });
  }
}
function handset(a: Studio, s: number) {
  const { g } = a;
  const x = 0.913 * s;
  g.tube(strawberry, [
    [x, 1.05, 0.254, 0.124],
    [x + s * 0.161, 1.38, 0.107, 0.116],
    [x + s * 0.115, 1.58, 0.133, 0.142],
    [x, 1.802, 0.254, 0.153],
  ]);
  for (const y of [1.075, 1.813]) {
    g.oval(x, y, 0.27, [0.194, 0.183, 0.172], strawberry);
    g.oval(x, y, 0.395, [0.165, 0.17, 0.084], 0xb82b49);
    for (let k = 0; k < 5; k++)
      g.oval(
        x + 0.071 * sin((k * turn) / 5),
        y + 0.071 * cos((k * turn) / 5),
        0.471,
        0.022,
        ink,
        0,
        1,
      );
  }
}
function swirl(a: Studio) {
  const { g, skin } = a;
  cone(a, 0, 1.037, 0, 0.788, -0.328, 0.718);
  for (const side of [-1, 1]) {
    const points: Knot[] = [];
    const count = g.draft ? 24 : 48;
    for (let i = 0; i <= count; i++) {
      const f = i / count,
        theta = turn * 1.915 * f + (side === 1 ? 0 : Math.PI);
      const r = 0.486 * (1 - f ** 1.86);
      points.push([
        sin(theta) * r,
        1.117 + 1.324 * f,
        cos(theta) * r,
        0.265 * (1 - f ** 4.57),
      ]);
    }
    g.tube(side === 1 ? skin : snow, points, a.enamel);
  }
  if (!g.draft)
    for (let i = 0; i < 11; i++) {
      const t = (i + 0.51) / 11,
        angle = turn * 1.91 * t;
      g.oval(
        (0.7 - 0.523 * t * t) * sin(angle),
        1.288 + t,
        0.717 * cos(angle) * (1 - 0.655 * t * t),
        0.051,
        i % 2 ? strawberry : gold,
        0,
        2,
      );
    }
}
export function octo(a: Studio) {
  const { g, slot, star, skin, shade, enamel } = a;
  const cloud = slot === 12,
    clock = slot === 9,
    sundae = slot === 10;
  tentacles(
    a,
    cloud ? sky : skin,
    slot === 11 ? 1.04 : 1,
    cloud ? 1.113 : 0.942,
  );
  a.group(slot === 7 || slot === 11 ? 21 : 28, () => {
    g.oval(0, 1.373, 0, [0.691, 0.762, 0.696], skin, 0, enamel);
    if (slot === 7) {
      for (let j = -2; j <= 2; j++) {
        const h = 1.42 + 0.091 * j;
        g.tube(
          shade,
          Array.from({ length: 7 }, (_, i): Knot => {
            const x = (i - 3) * (0.069 - 0.007 * j * j);
            return [
              x,
              h,
              -0.696 *
                Math.sqrt(1 - (x / 0.691) ** 2 - ((h - 1.373) / 0.762) ** 2),
              0.023,
            ];
          }),
          1,
        );
      }
      if (star === 5) {
        for (let i = 0; i < 3; i++)
          g.tube(
            a.trim,
            Array.from({ length: 7 }, (_, j): Knot => {
              const t = (j - 3) * 0.249,
                r = 0.179 + 0.116 * i;
              return [
                sin(t) * r,
                1.536 + cos(t) * r,
                -0.623 + 0.049 * i,
                0.029,
              ];
            }),
            2,
          );
      }
    }
    if (sundae) {
      swirl(a);
      g.oval(0, 1.349, 0.519, [0.491, 0.311, 0.292], skin);
    }
    if (cloud) {
      pom(a, -0.081, 1.541, -0.041, 0.74, skin);
      mirror((s) => {
        pom(a, s * 0.617, 1.339, -0.097, 0.391, skin);
        if (star === 5) {
          g.ring([s * 0.353, 1.088, 0.539], 0.094, 0.017, a.trim);
          drop(a, s * 0.353, 0.927, 0.534, 0.083, a.trim);
        }
      });
      g.oval(0, 1.466, 0.493, [0.578, 0.452, 0.348], snow);
    }
    if (clock) {
      dial(a, 0, 1.373, 0.533, 0.697, false);
      for (const s of [-1, 1]) {
        bell(a, s * 0.503, 2.067, 0.17, 0.215, s * 0.633);
        g.tube(shade, [
          [s * 0.498, 2.064, 0.159, 0.039],
          [s * 0.377, 1.808, 0.429, 0.044],
        ]);
      }
    }
    const z = clock ? 0.69 : cloud ? 0.822 : sundae ? 0.783 : 0.644;
    const faceY = clock ? 1.247 : cloud ? 1.515 : sundae ? 1.408 : 1.375;
    mirror((s) => {
      a.eye(
        0.247 * s,
        faceY,
        z,
        sundae ? 0.137 : 0.144,
        slot === 11 || slot === 7
          ? "fierce"
          : sundae && s === 1
            ? "closed"
            : "bright",
        shade,
      );
      if (!g.draft && slot !== 9)
        g.oval(
          s * 0.398,
          faceY - 0.119,
          z - 0.071,
          [0.091, 0.041, 0.039],
          blush,
          s * 0.238,
          1,
        );
      if (star > 1) a.jewel(s * 0.341, faceY + 0.282, z - 0.117, 0.087, s);
    });
    a.mouth(
      0,
      faceY - 0.119,
      z + (sundae ? 0.029 : 0.018),
      sundae ? 0.091 : 0.118,
    );
    if (slot === 11) bolt(a, 0, 1.642, 0.632, 0.387, 0xff9718);
    if (!sundae && !clock)
      for (let j = 0; j < 4; j++)
        g.oval(
          0.258 * cos(j * 4.8),
          1.824 + j * 0.076,
          0.495 - j * 0.081,
          0.062 - j * 0.009,
          shade,
          0,
          1,
        );
    a.crest(0, slot === 10 ? 2.251 : slot === 12 ? 2.232 : 2.091, 0.136, 0.31);
  });
  if (slot === 7)
    mirror((s) =>
      a.group(23, () => {
        g.tube(skin, [
          [s * 0.386, 1.143, -0.128, 0.167],
          [s * 0.684, 0.967, -0.06, 0.117],
          [s * 0.904, 1.06, 0.123, 0.113],
        ]);
        handset(a, s);
      }),
    );
  if (slot === 9)
    a.group(23, () => {
      g.tube(skin, [
        [-0.45, 0.823, 0.067, 0.194],
        [-0.856, 1.137, 0.459, 0.146],
        [-0.884, 1.571, 0.594, 0.12],
        [-0.574, 1.737, 0.709, 0.094],
        [-0.29, 1.741, 0.733, 0.001],
      ]);
      for (let j = 0; j < 3; j++)
        g.oval(
          -0.846 + j * 0.027,
          1.277 + j * 0.149,
          0.64 + j * 0.037,
          0.059,
          cream,
        );
    });
  if (slot === 11)
    a.group(34, () =>
      mirror((s) => bolt(a, s * 0.5, 1.784, -0.499, 0.538, amber)),
    );
}
