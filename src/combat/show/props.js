// Small unlit prop meshes in the stage's world space. Each one lives for the
// lifetime of a single WebGL context; the per-frame code never uploads a VBO.
const { PI, sin, cos } = Math,
  TAU = PI * 2;
function mesh(fn) {
  const vertices = [],
    indices = [];
  function strip(n, point, hex) {
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    for (let j = 0; j <= n; j++) {
      const k = vertices.length / 11;
      for (const row of [0, 1])
        vertices.push(...point(j / n, row), 0, 1, 0, ...rgb, 6, 0);
      if (j) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  fn(strip);
  return {
    vertices: new Float32Array(vertices),
    indices: new Uint16Array(indices),
  };
}
function syrup(strip) {
  // Strawberry puddle with a curved pink lip, white shine and sprinkled sugar.
  function rim(x) {
    return 0.943 + sin(x * 9) * 0.034 + cos(x * 13) * 0.028;
  }
  for (const [outer, inner, h, color] of [
    [1, 0.96, 0, "#cf4572"],
    [0.96, 0.921, 0.001, "#ff8e9f"],
    [0.921, 0.875, 0.002, "#ffcfcc"],
    [0.875, 0, 0.003, "#ff94af"],
  ]) {
    strip(
      84,
      (u, v) => {
        const a = u * TAU,
          r = rim(a) * (v ? inner : outer);
        return [cos(a) * r, h, sin(a) * r];
      },
      color,
    );
  }
  strip(
    62,
    (u, v) => {
      const a = u * 11,
        r = 0.14 + u * 0.61 + sin(PI * u) * 0.068 * v;
      return [cos(a) * r, 0.005, sin(a) * r];
    },
    "#ffb5c4",
  );
  for (let i = 0; i < 22; i++) {
    const a = 2.4 * i,
      r = 0.23 + (0.57 * ((i * 29) % 22)) / 21;
    const x = cos(a) * r,
      z = sin(a) * r;
    const rot = i * 4.78;
    strip(
      1,
      (u, v) => [
        x + (u - 0.5) * cos(rot) * 0.091 + (v - 0.5) * sin(rot) * 0.036,
        0.007,
        z + (u - 0.5) * sin(rot) * 0.091 - (v - 0.5) * cos(rot) * 0.036,
      ],
      ["#fffaff", "#ff6297", "#ffeb91", "#fffaff", "#f66196", "#ab69dc"][i % 6],
    );
  }
}
function parasol(strip) {
  const point = (a, r) => [
    cos(a) * r,
    0.5 * (1 - r * r) + 0.048 * cos(a * 8) * r,
    sin(a) * r,
  ];
  for (let j = 0; j < 8; j++) {
    const angle = (u) => (TAU * (j + u)) / 8;
    for (let r = 0; r < 6; r++)
      strip(
        6,
        (u, v) => point(angle(u), (r + v) / 6),
        j % 2 ? "#fff5bf" : "#ffae28",
      );
    strip(6, (u, v) => point(angle(u), 1 + v * 0.038), "#ac4c36");
    strip(6, (u, v) => point(angle(u), 0.9 + v * 0.036), "#fff7d5");
    strip(6, (u, v) => point(angle(v * 0.048), u), "#ea7b22");
  }
}
// Cylinders and projectiles are physical bodies. Axial stripes and facets
// make their rotation visible as they cross in front of, or behind, a pet.
function scoop(strip) {
  const bands = [
    "#973b5f",
    "#dd5284",
    "#ff83ad",
    "#ffacbc",
    "#fff1c1",
    "#ffe8db",
  ];
  for (let j = 0; j < 6; j++) {
    strip(
      16,
      (f, v) => {
        const angle = f * TAU;
        const lat = PI * ((j + v) / 6 - 0.5);
        return [cos(angle) * cos(lat), sin(lat), sin(angle) * cos(lat)];
      },
      bands[j],
    );
  }
  for (let j = 0; j < 11; j++) {
    const angle = j * 2.4;
    strip(
      2,
      (f, v) => {
        const a = angle + 0.23 * f;
        const lat = 0.09 + sin(j * 3.3) * 0.43 + 0.19 * f + 0.105 * v;
        return [
          1.035 * cos(a) * cos(lat),
          1.035 * sin(lat),
          1.035 * sin(a) * cos(lat),
        ];
      },
      j % 2 ? "#fff9d3" : "#915a96",
    );
  }
}
function reed(strip) {
  for (let j = 0; j < 12; j++) {
    strip(
      1,
      (f, v) => {
        const a = ((f + j) * TAU) / 12;
        return [cos(a) * 0.76, (v - 0.5) * 2.05, sin(a) * 0.76];
      },
      ["#4c943d", "#80cb57", "#bcea53", "#8acb53", "#51843a", "#2c7841"][j % 6],
    );
  }
  for (const y of [-1.04, 1.04]) {
    strip(
      12,
      (f, v) => [cos(f * TAU) * v * 0.76, y, sin(f * TAU) * v * 0.76],
      "#3a5035",
    );
    strip(
      12,
      (f, v) => [
        cos(f * TAU) * (0.58 + 0.27 * v),
        y * 1.01,
        sin(f * TAU) * (0.58 + 0.27 * v),
      ],
      "#ffde78",
    );
    strip(
      12,
      (f, v) => [
        cos(f * TAU) * 0.77,
        y * (0.6 + 0.09 * v),
        sin(f * TAU) * 0.77,
      ],
      "#fff4aa",
    );
  }
}
function iceberg(strip) {
  for (let j = 0; j < 5; j++) {
    const point = (u, r, y) => [
      cos(((u + j) * TAU) / 5) * r,
      y,
      sin(((u + j) * TAU) / 5) * r,
    ];
    strip(
      1,
      (u, v) => point(u, 0.82 + 0.17 * v, -0.8 + v * 1.22),
      ["#4fd0e8", "#9fefff", "#45b7e4", "#69ffe7", "#4393d7"][j],
    );
    strip(
      1,
      (u, v) => point(u, 0.99 * (1 - v), 0.42 + v * 0.6),
      j % 2 ? "#c2fff9" : "#efffff",
    );
  }
}
function vortex(strip) {
  for (let j = 0; j < 4; j++) {
    const sweep = (u, v, r, h) => {
      const a = u * 2.3 + (TAU * j) / 4;
      const k = sin(u * PI) ** 0.65,
        l = 0.92 - u * 0.44 + v * 0.13 * k + r;
      return [cos(a) * l, 0.11 + u * 0.54 + k * 0.031 * v + h, sin(a) * l];
    };
    strip(18, (u, v) => sweep(u, v, 0, 0), "#9e51e9");
    strip(18, (u, v) => sweep(u, v, 0.024, 0.041), "#f3ceff");
    strip(18, (u, v) => sweep(u, v, 0.08, 0.12), "#fff9f0");
  }
}
function speedWake(strip) {
  // Local +Z points in the direction of travel.
  for (const side of [-1, 1]) {
    for (const [bias, width, height, col] of [
      [0.06, 0.18, 0, "#1488cf"],
      [0, 0.125, 0.015, "#4fdcf0"],
      [-0.024, 0.056, 0.066, "#e5fcff"],
    ]) {
      strip(
        15,
        (u, v) => [
          side * (0.225 + bias + u * 0.69 + v * width * sin(u * PI)),
          height + sin(u * PI) * (0.12 + 0.065 * v),
          -0.06 - 1.64 * u,
        ],
        col,
      );
    }
  }
}
function crater(strip) {
  for (let i = 0; i < 11; i++) {
    let a = i * 2.4;
    strip(
      5,
      (u, v) => {
        const l = 0.25 + u * (0.64 + 0.1 * cos(i * 2.7)),
          b = a + 0.05 * sin(u * 21) + (v - 0.5) * 0.084 * (1 - u);
        return [cos(b) * l, 0, sin(b) * l];
      },
      "#ac5037",
    );
  }
}
// Two tapered arcs stop short of the rim to leave eliminations legible.
function chime(strip) {
  for (const i of [-1, 1]) {
    for (const [r, thickness, h, tint] of [
      [1, 0.04, 0.002, "#ce652b"],
      [0.994, 0.024, 0.007, "#fff5a1"],
    ]) {
      strip(
        34,
        (u, v) => {
          const a = (u - 0.5) * 2.5 + i * PI * 0.5;
          const d = r - v * thickness * sin(u * PI);
          return [d * cos(a), h, d * sin(a)];
        },
        tint,
      );
    }
  }
}
function streak(strip) {
  for (const i of [-1, 1]) {
    for (const [x, h, tint] of [
      [0.12, 0.015, "#ef663b"],
      [0.07, 0.031, "#ffde46"],
      [0, 0.052, "#fffbdd"],
    ]) {
      strip(
        5,
        (u, v) => [
          i * (x + 0.23 + 0.29 * u + 0.076 * v),
          h,
          -0.09 - 1.4 * u + 0.16 * v * sin(PI * u),
        ],
        tint,
      );
    }
  }
}
function target(strip, color = "#ee493a") {
  for (let i = 0; i < 8; i++) {
    const theta = (u) => (TAU * (i + 0.85 * u)) / 8;
    strip(
      10,
      (u, v) => [
        cos(theta(u)) * (1 - 0.08 * v),
        0,
        sin(theta(u)) * (1 - 0.08 * v),
      ],
      color,
    );
    strip(
      10,
      (u, v) => [
        cos(theta(u)) * (0.87 - 0.03 * v),
        0,
        sin(theta(u)) * (0.87 - 0.03 * v),
      ],
      "#fffdfb",
    );
  }
}
export function props({ insert, cache }) {
  for (const [id, build] of Object.entries({
    syrup,
    scoop,
    reed,
    iceberg,
    sunshade: parasol,
    vortex,
    speedWake,
    crater,
    chime,
    streak,
    lid: (strip) => target(strip, "#b54b9a"),
    bullseye: target,
    ourTarget: (strip) => target(strip, "#027571"),
  })) {
    if (!cache[id]) insert(id, mesh(build));
  }
}
