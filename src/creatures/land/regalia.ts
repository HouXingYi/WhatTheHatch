import { sin, cos, turn } from "../../model/mesh";
import { type Kit, gold, white, candy, blush } from "./kit";

// The mounting point is local to the limb. This keeps all fittings in its animation group.
export function brooch(g: Kit, s: number, wide = 1) {
  if (g.star < 3) return;
  if (g.star === 3) {
    for (let i = 0; i < 5; i++) {
      const a = (i * turn) / 5;
      g.oval(
        0.113 * sin(a),
        0.113 * cos(a),
        0.009,
        [0.063, 0.094, 0.067],
        candy,
        -a,
      );
    }
    g.oval(0, 0, 0.073, 0.081, gold, 0, 2);
    return;
  }
  const col = g.star === 5 ? gold : g.accent;
  g.oval(0, 0, 0, [0.151, 0.141, 0.087], col, 0, 2);
  g.oval(0, 0, 0.065, [0.11, 0.106, 0.071], g.deep);
  g.jewel(0, 0.005, 0.137, 0.086, white);
  if (g.star === 5) {
    for (let i = 0; i < 3; i++) {
      const x = s * wide;
      g.tube(
        i === 1 ? white : gold,
        [
          [x * 0.045, 0.039, -0.03, 0.049],
          [x * 0.212, 0.091 + i * 0.068, -0.066, 0.072],
          [x * (0.487 - 0.056 * i), 0.139 + 0.159 * i, -0.138, 0],
        ],
        2,
      );
    }
    g.tube(
      gold,
      [
        [0.003, -0.094, 0, 0.015],
        [0.008, -0.211, 0.015, 0.017],
      ],
      2,
    );
    g.gem(0.006, -0.251, 0.026, 0.097, blush);
  }
}

// A curved comb for the horns, arched shells and the tops of hats.
export function coronet(g: Kit) {
  if (g.star < 4) return;
  const col = g.star === 5 ? gold : g.accent;
  g.oval(0, 0, 0, [0.22, 0.066, 0.222], col, 0, 2);
  for (let i = 0; i < 6; i++) {
    const h = i % 2 ? 0.194 : 0.296;
    const a = (i * turn) / 6,
      x = sin(a),
      z = cos(a);
    g.tube(
      col,
      [
        [x * 0.151, 0.022, z * 0.151, 0.065],
        [x * 0.182, 0.11, z * 0.182, 0.081],
        [x * 0.233, h, z * 0.233, 0],
      ],
      2,
    );
    if (g.star === 5)
      g.oval(x * 0.231, h, z * 0.231, 0.045, i % 2 ? white : gold, 0, 2);
  }
  g.gem(0, 0.131, 0.264, 0.082, g.deep);
}

// Feather fans turned down the profile. Keep room for the tail to swing through.
export function fins(g: Kit, s: number) {
  const col = g.star === 5 ? gold : g.accent;
  if (g.star < 3) return;
  g.oval(0, 0, 0, [0.055, 0.137, 0.141], col, 0, 2);
  g.oval(s * 0.038, 0, 0, 0.093, g.deep, 0, 1);
  if (g.star === 3) return;
  for (let i = 0; i < (g.star === 5 ? 3 : 1); i++) {
    const t = i / 2;
    g.plume(
      i === 1 ? white : col,
      0.102,
      [0, 0.035, -0.007],
      [s * 0.146, 0.046, -0.18],
      [s * 0.186, 0.009 + 0.212 * t, -0.251],
      [s * 0.192, 0.11 + 0.392 * t, -0.49 + t * 0.119],
      2,
    );
  }
  g.spark(0.13 * s, 0.018, 0.006, 0.081, s);
}
