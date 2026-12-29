import {
  type Studio,
  mirror,
  turn,
  sin,
  cos,
  ink,
  snow,
  deep,
  pink,
  sky,
  strawberry,
  chocolate,
  pom,
  pad,
  bamboo,
} from "./studio";
import { screen, bolt, drop, cone, scoop, cherry, parasol } from "./props";
import { snout } from "./croc";

export function pandaFace(a: Studio, y: number, z: number, r: number) {
  const { g, skin, shade, star, slot } = a;
  const fur = slot === 51 ? snow : skin;
  const patch = slot === 51 ? deep : shade;
  const clock = slot === 23,
    fluffy = slot === 24,
    lens = slot === 19,
    smile = slot === 20 || slot === 57 || slot === 51;
  g.oval(0, y, z, [0.783 * r, 0.661 * r, 0.589 * r], fur, 0, a.enamel);
  mirror((s) => {
    const x = s * 0.341 * r;
    if (fluffy)
      pom(a, s * 0.569 * r, y + 0.496 * r, z - 0.047 * r, 0.231 * r, patch);
    else if (slot === 22)
      scoop(
        a,
        s * 0.587 * r,
        y + 0.403 * r,
        z - 0.045 * r,
        0.239 * r,
        chocolate,
      );
    else
      g.oval(
        s * 0.609 * r,
        y + 0.428 * r,
        z - 0.054 * r,
        [0.246 * r, 0.257 * r, 0.216 * r],
        patch,
        s * 0.13,
        star === 5 ? 5 : 0,
      );
    g.oval(
      s * 0.607 * r,
      y + 0.45 * r,
      z + 0.078 * r,
      [0.151 * r, 0.148 * r, 0.095 * r],
      star > 2 ? a.trim : 0x68536e,
    );
    const eyeY = y + 0.059 * r;
    g.oval(
      x,
      eyeY,
      z + 0.527 * r,
      [r * 0.179, r * 0.241, r * 0.097],
      smile ? 0x544058 : patch,
      s * 0.634,
      star === 5 ? 5 : 0,
    );
    if (clock) bolt(a, x, eyeY - 0.146 * r, z + 0.635 * r, 0.301 * r, 0xffcb31);
    else {
      if (lens)
        g.ring(
          [x, eyeY, z + 0.618 * r],
          0.135 * r,
          0.021 * r,
          star >= 2 ? a.trim : 0xc8edff,
        );
      a.eye(
        x,
        eyeY,
        z + 0.627 * r,
        (fluffy || smile ? 0.151 : lens ? 0.13 : 0.116) * r,
        slot === 22 ? "star" : fluffy ? "sleep" : smile ? "closed" : "bright",
        lens ? 0x448ad2 : 0xa56a4d,
      );
    }
    if (star >= 2)
      a.jewel(s * 0.189 * r, y + 0.29 * r, z + 0.52 * r, r * 0.086, s);
    g.oval(
      s * 0.481 * r,
      y - 0.128 * r,
      z + 0.445 * r,
      [0.107 * r, 0.048 * r, 0.059 * r],
      pink,
      s * 0.436,
      1,
    );
  });
  if (star === 5 && slot !== 23) {
    // A folded ribbon hugs the left ear, above the eye patch.
    const x = -0.541 * r,
      h = y + 0.561 * r,
      d = z + 0.108 * r;
    mirror((s) => {
      g.oval(
        x + s * 0.119 * r,
        h - 0.018 * r,
        d,
        [0.148 * r, 0.097 * r, 0.074 * r],
        a.trim,
        s * 0.373,
        2,
      );
      g.tube(
        a.trim,
        [
          [x, h, d, 0.057 * r],
          [x + s * 0.128 * r, h - 0.108 * r, d + 0.029 * r, 0.039 * r],
          [x + s * 0.156 * r, h - 0.224 * r, d + 0.058 * r, 0.002],
        ],
        2,
      );
    });
    g.gem(x, h, d + 0.067 * r, 0.108 * r, sky);
  }
  if (slot === 51) {
    a.crest(0, y + 0.591 * r, z + 0.083, 0.316);
    snout(
      a,
      [0, y - 0.341, z + 0.377],
      r * 0.391,
      r * 0.621,
      r * 0.118,
      a.skin,
    );
    return;
  }
  g.oval(
    0,
    y - 0.047 * r,
    z + 0.593 * r,
    [0.08 * r, 0.048 * r, 0.058 * r],
    ink,
    0,
    1,
  );
  mirror((s) => {
    g.tube(
      ink,
      [
        [0, y - 0.079 * r, z + 0.611 * r, 0.009 * r],
        [s * 0.07 * r, y - 0.139 * r, z + 0.601 * r, 0.018 * r],
        [s * 0.149 * r, y - 0.102 * r, z + 0.551 * r, 0.006 * r],
      ],
      1,
    );
  });
  if (!fluffy) a.mouth(0, y - 0.219 * r, z + 0.582 * r, 0.119 * r);
  a.crest(0, y + 0.608 * r, z + 0.071 * r, 0.308 * r);
}
function staff(a: Studio) {
  const { g, shade, trim } = a;
  g.tube(
    trim,
    [
      [0, 0.376, 0.483, 0.049],
      [0, 2.43, 0.36, 0.051],
    ],
    2,
  );
  g.tube(shade, [
    [0, 0.448, 0.483, 0.072],
    [0, 0.181, 0.483, 0.071],
    [0.141, 0.132, 0.483, 0.071],
    [0.228, 0.303, 0.483, 0.068],
  ]);
  g.oval(0.228, 0.297, 0.483, 0.079, trim, 0, 2);
  parasol(
    a,
    0,
    1.973,
    0.361,
    1.178,
    a.star === 1 ? strawberry : shade,
    a.star === 5 ? 0xffc444 : snow,
  );
  mirror((s) => {
    g.oval(0.893 * s, 2.293, 0.253, 0.227, shade);
    g.oval(0.893 * s, 2.293, 0.401, 0.135, 0x896476);
  });
}
function parachute(a: Studio) {
  const { g, skin, shade } = a;
  staff(a);
  g.oval(-0.218, 0.823, 0.115, [0.411, 0.38, 0.351], skin, 0.361);
  g.oval(-0.218, 0.771, -0.208, 0.151, snow);
  pandaFace(a, 1.284, 0.344, 0.711);
  for (const s of [-1, 1]) {
    const x = s * 0.345 - 0.211;
    g.oval(x, 0.571, 0.271, [0.148, 0.246, 0.191], shade);
    pad(a, x, 0.519, 0.414, 0.172, shade);
  }
  g.oval(0.143, 1.024, 0.538, [0.143, 0.256, 0.164], shade, 0.219);
  g.oval(-0.148, 0.864, 0.563, [0.117, 0.226, 0.134], shade, -0.791);
}
function sundae(a: Studio) {
  const { g } = a;
  cone(a, 0, 0.768, -0.036, 0.822, -0.688, 0.699);
  g.oval(0, 0.811, -0.026, [0.809, 0.185, 0.843], snow);
  for (let j = 0; j < 11; j++) {
    const t = (j * turn) / 11,
      x = 0.77 * sin(t),
      z = 0.767 * cos(t);
    g.oval(x, 0.851, z, [0.131, 0.162 + 0.036 * cos(j * 4), 0.139], snow);
    g.oval(x, 0.916, z, [0.145, 0.079, 0.141], strawberry);
    if (j % 3 === 0) {
      g.tube(strawberry, [
        [x, 0.9, z, 0.059],
        [x * 1.099, 0.811, z * 1.092, 0.056],
        [x * 1.129, 0.64, z * 1.135, 0.031],
      ]);
      g.oval(x * 1.129, 0.639, z * 1.135, 0.047, strawberry);
    }
  }
  pandaFace(a, 1.288, 0.013, 1.031);
  mirror((s) =>
    g.oval(s * 0.358, 0.927, 0.567, [0.238, 0.192, 0.246], chocolate),
  );
  a.group(34, () => {
    scoop(a, 0, 1.841, 0.108, 0.307, strawberry);
    scoop(a, 0.084, 2.026, -0.032, 0.249, snow, false);
    cherry(a, -0.13, 2.185, 0.076, 0.168);
    mirror((s) => g.oval(0.287 * s, 1.973, 0.343, 0.098, 0x454288));
  });
}
function storm(a: Studio) {
  const { g, shade, skin } = a;
  pandaFace(a, 1.673, 0, 0.871);
  g.oval(0, 1.034, 0, [0.75, 0.584, 0.677], shade);
  a.group(34, () => {
    for (let j = 0; j < 7; j++) {
      const t = (j * turn) / 7;
      pom(a, 0.664 * sin(t), 0.817, 0.624 * cos(t), 0.292, shade);
      pom(a, 0.605 * sin(t + 0.44), 1.119, 0.579 * cos(t + 0.44), 0.284, skin);
      drop(
        a,
        0.704 * sin(t),
        0.202 + 0.108 * sin(7 * j),
        0.613 * cos(t),
        0.087,
        sky,
      );
    }
  });
  mirror((s) =>
    g.oval(s * 0.161, 1.225, 0.648, [0.153, 0.251, 0.206], deep, -s * 0.786),
  );
}
function staticPanda(a: Studio) {
  const { g, shade, skin, star } = a;
  pandaFace(a, 1.25, 0, 1.16);
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 18; i++) {
      const t = ((i + j * 0.5) * turn) / 18,
        x = sin(t),
        y = cos(t);
      const z = 0.389 - j * 0.401;
      const h = (j === 1 ? 1.149 : 1.01) + 0.062 * cos(i * 11);
      g.tube(j === 1 ? (star === 1 ? 0xb1a6dc : a.trim) : skin, [
        [x * 0.521, 1.25 + y * 0.468, z, 0.084],
        [x * 0.783, 1.25 + y * 0.702, z, 0.132],
        [x * h, 1.25 + y * (h - 0.071), z + 0.16 * sin(i * 4), 0.001],
      ]);
    }
  }
  a.group(34, () =>
    mirror((s) => {
      bolt(a, 0.939 * s, 1.341, 0.192, 0.729);
      bolt(a, 0.161 * s, 1.997, 0.186, 0.599);
    }),
  );
  mirror((s) =>
    g.oval(0.407 * s, 0.268, 0, [0.242, 0.307, 0.206], shade, s * 0.643),
  );
}
export function panda(a: Studio) {
  const { g, skin, shade, slot } = a;
  switch (slot) {
    case 19:
      g.oval(0, 0.924, 0, [0.692, 0.721, 0.499], skin, 0, 0, 0.423);
      screen(a, 0, 0.943, 0.514, 0.527);
      // The phone has a raised rear camera island and a small panda paw mark.
      g.oval(0.261, 1.296, -0.464, [0.249, 0.228, 0.062], shade, 0, 1, 0.39);
      for (const side of [-1, 1]) {
        g.oval(0.261 + side * 0.098, 1.31, -0.53, 0.098, ink);
        g.ring([0.261 + side * 0.098, 1.31, -0.569], 0.077, 0.016, a.trim);
        g.oval(0.298 + side * 0.098, 1.335, -0.614, 0.021, sky, 0, 4);
      }
      g.oval(0, 0.798, -0.494, [0.113, 0.072, 0.021], shade);
      for (let i = -1; i <= 1; i++)
        g.oval(
          0.104 * i,
          0.951 - 0.033 * i * i,
          -0.494,
          [0.047, 0.052, 0.019],
          shade,
        );
      if (a.star === 5)
        for (const side of [-1, 1]) {
          g.tube(
            a.trim,
            [
              [0.584 * side, 0.325, -0.348, 0.029],
              [0.679 * side, 0.71, -0.403, 0.027],
              [0.686 * side, 1.2, -0.41, 0.025],
              [0.61 * side, 1.429, -0.33, 0.018],
            ],
            2,
          );
        }
      a.group(21, () => pandaFace(a, 1.916, 0, 0.791));
      mirror((s) => {
        g.oval(s * 0.356, 0.223, 0.076, [0.219, 0.216, 0.298], shade);
        a.group(23, () => {
          const raised = s === 1;
          g.oval(
            0.708 * s,
            1.097 + 0.161 * s,
            0,
            [0.184, 0.354, 0.214],
            shade,
            -0.755,
          );
          if (raised) pad(a, 0.923, 1.468, 0.039, 0.187, shade);
        });
      });
      break;
    case 20:
      a.group(22, () => parachute(a));
      break;
    case 22:
      sundae(a);
      break;
    case 23:
      a.group(28, () => staticPanda(a));
      break;
    case 24:
      storm(a);
      break;
    case 51:
      g.oval(0, 0.726, -0.117, [0.717, 0.697, 0.762], snow);
      g.oval(0, 0.914, -0.25, [0.772, 0.487, 0.678], skin);
      a.group(21, () => pandaFace(a, 1.614, 0.094, 1.064));
      mirror((s) => {
        pad(a, s * 0.611, 0.361, 0.376, 0.316);
        g.oval(s * 0.317, 0.903, 0.541, [0.278, 0.206, 0.291], deep, s * 0.46);
      });
      a.group(27, () => bamboo(a, 0.03, 1.038, 0.887, 1.033, 0.438));
      a.group(24, () => {
        g.tube(skin, [
          [0, 0.469, -0.536, 0.316],
          [0.498, 0.388, -0.895, 0.215],
          [1.047, 0.544, -0.888, 0.151],
          [1.178, 0.893, -0.617, 0.001],
        ]);
        for (let j = 0; j < 4; j++)
          g.oval(
            0.206 + j * 0.261,
            0.672 + 0.057 * j,
            -0.716,
            [0.089, 0.148, 0.111],
            shade,
            j * -0.231,
          );
      });
      break;
  }
}
