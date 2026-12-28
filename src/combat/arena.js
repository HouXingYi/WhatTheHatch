"use strict";
const TAU = Math.PI * 2,
  PI = Math.PI,
  co = Math.cos,
  sn = Math.sin;
const vec = (a, b) => a.map((t, i) => t + b[i]),
  sub = (a, b) => a.map((t, i) => t - b[i]),
  times = (a, m) => a.map((t) => t * m);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a) => times(a, 1 / (Math.sqrt(dot(a, a)) || 1)),
  clip = (x, a, b) => Math.min(b, Math.max(a, x));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

function atelier(make) {
  let v = [],
    t = [],
    group = 0;
  function grid(n, m, sample, color, mat, flip, write) {
    const start = v.length / 11;
    let solid = typeof color === "string" ? rgb(color) : null;
    let a, b, c, d;
    for (let j = 0; j <= m; j++) {
      let y = j / m;
      for (let i = 0; i <= n; i++) {
        let x = i / n,
          pt = sample(x, y);
        let p = pt.slice(0, 3),
          N;
        if (pt.length >= 6) N = pt.slice(3, 6);
        else {
          let du = 0.0007,
            dv = 0.0007;
          let deriv = (u, w) =>
            sub(
              sample(clip(u + du * a, 0, 1), clip(w + dv * b, 0, 1)),
              sample(clip(u - du * a, 0, 1), clip(w - dv * b, 0, 1)),
            );
          a = 1;
          b = 0;
          let X = deriv(x, clip(y, 0.0005, 0.9995));
          a = 0;
          b = 1;
          let Y = deriv(clip(x, 0.0005, 0.9995), y);
          N = unit(cross(X, Y));
        }
        if (flip) N = times(N, -1);
        if (dot(N, N) < 0.01) N = [0, 1, 0];
        let col = solid || rgb(color(x, y));
        v.push(...p, ...N, ...col, mat, group);
        if (i && j) {
          let q = start + j * (n + 1) + i;
          if (flip) t.push(q, q - 1, q - n - 2, q, q - n - 2, q - n - 1);
          else t.push(q, q - n - 2, q - 1, q, q - n - 1, q - n - 2);
        }
      }
    }
  }
  function surface(n, m, fn, col, mat = 0, flip = false) {
    grid(n, m, fn, col, mat, flip);
  }
  function e(center, r, col, theta = 0, yaw = 0, pitch = 0, mat = 0, n = 20) {
    const a = sn(theta),
      b = co(theta),
      s = sn(yaw),
      c = co(yaw),
      h = sn(pitch),
      f = co(pitch);
    function rot(x, y, z) {
      let u = x * b - y * a,
        V = x * a + y * b,
        vv = V * f - z * h,
        w = V * h + z * f;
      return [u * c + w * s, vv, w * c - u * s];
    }
    let rr = typeof r === "number" ? [r, r, r] : r;
    grid(
      n,
      Math.max(5, Math.round(n / 2)),
      (u, v) => {
        let lat = (v - 0.5) * PI,
          lon = u * TAU,
          k = co(lat),
          x = k * co(lon),
          y = k * sn(lon),
          z = sn(lat);
        const p = vec(center, rot(x * rr[0], y * rr[1], z * rr[2]));
        let n = unit(rot(x / rr[0], y / rr[1], z / rr[2]));
        return [...p, ...n, x, y];
      },
      col,
      mat,
      false,
    );
  }
  make({ e, surface });
  return { vertices: new Float32Array(v), indices: new Uint16Array(t) };
}
export function buildArena(upload) {
  function plate(rows, n = 96) {
    return atelier((g) => {
      for (const [r, h, b, j, col] of rows) {
        g.surface(
          n,
          1,
          (u, v) => {
            let a = u * TAU,
              l = v ? b : r;
            return [sn(a) * l, v ? j : h, co(a) * l];
          },
          col,
          6,
        );
      }
    });
  }
  upload(
    "stage",
    plate([
      [0.04, -0.32, 0.83, -0.29, "#5164aa"],
      [0.83, -0.29, 0.95, -0.18, "#42538d"],
      [0.95, -0.18, 0.96, -0.135, "#85f1ec"],
      [0.96, -0.135, 1.04, -0.12, "#424677"],
      [1.04, -0.12, 1.065, -0.055, "#e58b53"],
      [1.065, -0.055, 1.064, -0.025, "#ffb642"],
      [1.064, -0.025, 1.052, 0, "#ffde74"],
      [1.052, 0, 1.006, 0, "#fff4c9"],
      [1.006, 0, 0.988, 0, "#ec7147"],
      [0.988, 0, 0.954, 0, "#ffc675"],
      [0.954, 0, 0.936, 0, "#fff4d0"],
      [0.936, 0, 0.59, 0, "#ffdb86"],
      [0.59, 0, 0.575, 0, "#ffeeba"],
      [0.575, 0, 0.295, 0, "#ffdf8e"],
      [0.295, 0, 0.274, 0, "#fff1c4"],
      [0.274, 0, 0, 0, "#ffcf70"],
    ]),
  );
  upload(
    "stripe",
    atelier((g) => {
      for (let j = 0; j < 40; j++)
        g.surface(
          2,
          1,
          (u, v) => {
            let l = 0.954 + 0.034 * v,
              a = (TAU * (j + 0.6 * u + 0.25 * v)) / 40;
            return [sn(a) * l, 0.001, co(a) * l];
          },
          j % 2 ? "#fff2be" : "#f5854f",
          6,
        );
      for (let j of [-1, 1])
        g.surface(
          1,
          1,
          (u, v) => [j * (0.295 + u * 0.64), 0.002, v * 0.016 - 0.008],
          "#fff1c4",
          6,
        );
      g.surface(
        10,
        1,
        (u, v) => [
          v * sn(u * TAU) * (0.23 - 0.122 * (Math.round(u * 10) % 2)),
          0.003,
          v * co(u * TAU) * (0.23 - 0.122 * (Math.round(u * 10) % 2)),
        ],
        "#fff4ce",
        6,
      );
    }),
  );
  for (let n of [0, 1])
    upload(
      "pad" + n,
      plate(
        [
          [1, 0, 0.92, 0, "#fff9ee"],
          [0.92, 0, 0.77, 0, n ? "#ee504b" : "#008da3"],
          [0.77, 0, 0, 0, n ? "#fd9880" : "#51ddce"],
        ],
        32,
      ),
    );
  upload("shadow", plate([[1, 0, 0, 0, "#c48c5c"]], 28));
  for (const [key, fn] of Object.entries({
    ball: (g) => g.e([0, 0, 0], 1, "#ffffff", 0, 0, 0, 7, 10),
    shard: (g) =>
      g.surface(
        5,
        2,
        (u, v) => [
          sn(TAU * u) * sn(v * PI) * 0.36,
          v * 2,
          co(TAU * u) * sn(v * PI) * 0.36,
        ],
        (u) => (u < 0.5 ? "#aafafa" : "#56bade"),
        6,
      ),
    whirl: (g) => {
      for (let j = 0; j < 3; j++)
        g.surface(
          32,
          2,
          (u, v) => {
            let a = u * 5 + (TAU * j) / 3,
              r = 0.28 + 0.65 * u;
            return [
              r * sn(a),
              0.04 + u * 0.42 + sn(PI * u) * v * 0.22,
              r * co(a),
            ];
          },
          (u, v) => (v > 0.5 ? "#edffff" : "#18baff"),
          6,
        );
    },
    parasol: (g) =>
      g.surface(
        32,
        6,
        (u, v) => [
          v * sn(TAU * u),
          0.48 * (1 - v * v) + 0.07 * co(8 * u * TAU) * v,
          co(TAU * u) * v,
        ],
        (u) => (Math.floor(u * 16) % 2 ? "#77dcf8" : "#fffbf1"),
        6,
      ),
    ice: (g) =>
      g.surface(
        32,
        1,
        (u, v) => [sn(TAU * u) * v, 0, co(TAU * u) * v],
        (u) => (Math.floor(u * 12) % 2 ? "#b3efff" : "#90daff"),
        6,
      ),
  }))
    upload(key, atelier(fn));
}
