import { Form, sun } from "./sculpt";
import { sin, cos, turn } from "../model/mesh";
export function incubator(g: Form, egg: boolean) {
  const aqua = 0x16ccce,
    bright = 0x9affef,
    ink = 0x164362;
  if (egg) {
    for (const side of [-1, 1]) {
      g.group = side === 1 ? 19 : 20;
      g.surface(
        48,
        18,
        (u, v) => {
          const seam = 0.407 + 0.043 * cos(12 * u * turn);
          const h =
              Math.PI * ((side === 1 ? seam + v * (1 - seam) : v * seam) - 0.5),
            r = 0.817 * cos(h) * (1 - 0.221 * sin(h));
          return [sin(u * turn) * r, 1.26 + 1.126 * sin(h), cos(u * turn) * r];
        },
        0xfff5d6,
      );
    }
    g.group = 19;
    for (let i = 0; i < 7; i++) {
      const a = (i * turn) / 7;
      g.oval(
        0.799 * sin(a),
        1.27,
        0.799 * cos(a),
        0.111,
        i % 2 ? sun : aqua,
        0,
        2,
      );
      g.oval(
        0.637 * sin(a + 0.2),
        1.771,
        0.637 * cos(a + 0.2),
        0.053,
        sun,
        0,
        2,
      );
    }
    g.group = 20;
    for (let i = 0; i < 2; i++) {
      g.surface(
        84,
        4,
        (u, v) => {
          const a = turn * u,
            h = -0.62 + 0.058 * i + 0.044 * v + 0.056 * Math.cos(a * 7);
          const r = 0.827 * cos(h) * (1 - 0.221 * sin(h));
          return [r * sin(a), 1.26 + 1.126 * sin(h), r * cos(a)];
        },
        i ? sun : aqua,
        1,
      );
    }
    g.group = 19;
    g.oval(0, 1.36, 0.802, 0.248, ink);
    g.oval(0, 1.36, 0.871, 0.219, aqua, 0, 2);
    g.gem(0, 1.36, 1.09, 0.139, 0xffffff);
  } else {
    g.oval(0, 0.03, 0, [1.542, 0.201, 1.542], ink, 0, 0, 0.48);
    g.oval(0, 0.126, 0, [1.459, 0.189, 1.459], 0xfffbf1, 0, 0, 0.49);
    g.oval(0, 0.251, 0, [1.281, 0.115, 1.281], aqua, 0, 2);
    for (const [r, y, c] of [
      [1.21, 0.337, bright],
      [1.519, 0.033, bright],
      [0.94, 0.37, bright],
      [1.473, 0.174, sun],
    ])
      g.ring([0, y, 0], r, 0.034, c, [0.0001, 1, 0], 4);
    for (let i = 0; i < 10; i++) {
      const a = (i * turn) / 10;
      g.oval(1.443 * sin(a), 0.164, 1.443 * cos(a), [0.108, 0.1, 0.108], ink);
      g.oval(1.496 * sin(a), 0.202, 1.496 * cos(a), 0.066, bright, 0, 4);
    }
  }
}
