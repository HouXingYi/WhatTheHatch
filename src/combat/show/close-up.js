// Each cue is drawn twice, behind the animated mesh and in front of its feet.
// Keep the face clear through the timing peak and carry the same prop onto the field.
import {
  white,
  lemon,
  ink,
  oval,
  shape,
  sides,
  clamp,
  pop,
  place,
  mirror,
  flare,
} from "./ink";
import { paw, heart, bell, storm } from "./role-flourish";
import {
  arc,
  bead,
  line,
  caption,
  umbrella,
  clock,
  spark,
  discharge,
  cloud,
  drop,
  leaf,
  shoot,
  carrot,
  bamboo,
  screen,
  handset,
  rice,
  eye,
  photo,
  icicle,
  moon,
  mitten,
  claw,
  wall,
  wave,
  whale,
  feather,
  fire,
  fish,
  tooth,
  message,
} from "./emblems";
import { myth } from "./myth";
const { PI, abs, sin, cos } = Math,
  full = 2 * PI;
const glow = "#ffbd42",
  mint = "#6bffc4",
  peach = "#ffa9a2",
  rose = "#fb588a",
  ice = "#95f2ff";
function tentacle(c, x, y, h, color, t) {
  const pts = [0, 42];
  for (let i = 1; i <= 20; i++) {
    const f = i / 20;
    pts.push(f * x, 42 + (y - 42) * f + (h + sin(t * 16) * 9) * sin(PI * f));
  }
  line(c, pts, ink, 27);
  line(c, pts, color, 20);
  for (let i = 4; i < 21; i += 2)
    oval(c, pts[i * 2], pts[i * 2 + 1] + 2, 5, 4, "#ffdfa0", ink, 2);
}
function crest(c, t, color = ice) {
  for (let i = 0; i < 3; i++) {
    const d = (t * 2 + i / 3) % 1;
    arc(c, 0, 0, 114 + d * 82, -0.51, 0.5, color, (1 - d) * 20);
    arc(c, 0, 0, 121 + d * 82, -0.51, 0.5, white, (1 - d) * 4);
  }
}
function meteor(c, t, fn, count = 6) {
  for (let i = 0; i < count; i++) {
    const f = (t * 1.4 + i * 0.41) % 1;
    place(
      c,
      (i % 2 ? -1 : 1) * (68 + ((i * 23) % 100)),
      -163 + 301 * f,
      (i % 2 ? -1 : 1) * f * 4,
      0.42 + 0.2 * sin(i * 2 + 1),
      () => fn(c),
    );
  }
}
export function rainbow(c, x, y, u, v, h) {
  for (const [i, col] of [
    "#66347b",
    "#ff655c",
    "#ffe655",
    "#61e39d",
    "#5cbaff",
    white,
  ].entries()) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo((u + x) / 2, (y + v) / 2 - h, u, v);
    c.lineWidth = 30 - i * 5;
    c.strokeStyle = col;
    c.stroke();
  }
}
function dust(c, t, fn = flare) {
  for (let j = 0; j < 7; j++) {
    const u = (t * 2 + j * 0.142) % 1;
    const x = 102 + ((j * 73) % 75) + 32 * u,
      y = 31 - 102 * u;
    fn(c, x, y, (1 - u) * 0.94, t + j);
  }
}
function swirl(c, t, r, col) {
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2 + full * t;
    arc(c, 0, 0, r, a, a + 1.08, col, 13, 0.65);
    arc(c, 0, 0, r, a + 0.22, a + 1.01, white, 4, 0.65);
  }
}
function impact(c, x, y, k, t) {
  place(c, x, y, t * 0.26, k, () => {
    shape(
      c,
      "M-54 -9 L-24 -19 L-36 -60 L2 -35 L29 -60 L29 -18 L61 -28 L41 12 L57 35 L10 22 L-14 53 L-20 24 L-58 29 L-32 1Z",
      glow,
    );
    flare(c, 0, 0, 1.68, t);
  });
}
export function closeUp(c, slot, t, front) {
  c.save();
  c.lineCap = c.lineJoin = "round";
  c.globalAlpha *= clamp(t * 14) * clamp((1 - t) * 12);
  const hit = pop((t - 0.44) * 3.7),
    z = 0.75 + 0.25 * pop(t * 4);
  c.scale(z, z);
  const stamp = (fn, x, y, scale = 1, angle = 0, ...args) =>
    place(c, x, y, angle, scale, () => fn(c, ...args));
  const pair = (fn) => mirror(c, fn);
  const beat = sin(PI * t),
    triple = abs(sin(t * 3 * PI));
  if (slot > 76) myth(c, slot, t, front, stamp);
  else
    switch (slot) {
      case 2: // Slanting parasol, caught shower
        if (!front) {
          meteor(c, t, drop, 10);
          stamp(umbrella, 89, -28, 1.34 + hit * 0.7, 0.77, lemon);
        } else {
          stamp(drop, -111, 31 + 22 * hit, 0.78, -0.38);
          stamp(leaf, -140, 47, 0.86, -0.48);
          dust(c, t);
        }
        break;
      case 3:
        if (!front) {
          stamp(clock, 0, -3, 3.19, 0, t * 1.92);
          pair(() =>
            stamp(bell, 114, -59, 0.76, 0.23 * sin(36 * t), sin(34 * t)),
          );
        } else {
          stamp(clock, 123, 20, 0.94, 0.3 - 0.45 * hit, t * 0.96, peach);
          impact(c, 94, 58, 0.63 * hit, t);
        }
        break;
      case 4:
        if (!front) {
          shape(c, "M-211 -25 H-155 V8 H-97 V40 H-39 V103 H-211Z", "#f09c6b");
          shape(c, "M-211 -25 H-155 V8 H-97 V40 H-39", null, white, 8);
          for (let i = 0; i < 3; i++) {
            line(
              c,
              [-205 + i * 55, -8 + i * 31, -161 + i * 55, -8 + i * 31],
              "#a74b48",
              5,
            );
            line(
              c,
              [-196 + i * 55, 5 + i * 31, -176 + i * 55, 5 + i * 31],
              "#ffde70",
              4,
            );
          }
        } else
          for (let j = 0; j < 3; j++) {
            const f = (t + j / 3) % 1;
            stamp(
              bead,
              403 * f - 205,
              43 + 29 * sin(4 * f) - 38 * abs(sin(f * 3 * PI)),
              1.21,
              f * 7,
              22,
              [mint, peach, lemon][j],
            );
          }
        break;
      case 5:
        if (!front)
          pair(() => {
            stamp(spark, 145, -14, 1.47, -0.36);
            discharge(c, 30, -115, 124, -28, t);
          });
        else
          pair(() => {
            stamp(tooth, 140 - 47 * hit, 14, 1, -0.21 + 0.52 * hit);
            discharge(c, 98, 35, 39, 62, t);
          });
        break;
      case 6:
        if (!front) meteor(c, t, drop, 11);
        else
          pair(() => {
            for (let j = 0; j < 4; j++)
              stamp(
                leaf,
                74 + 21 * j,
                67 - (j * 11 + 8) * hit,
                0.4 + hit * 0.55,
                j * 0.52 - 1.3 + 0.19 * sin(j + 14 * t),
              );
            stamp(drop, 138, -58 + 86 * t, 0.48);
          });
        break;
      case 7:
        if (!front)
          pair(() => {
            for (let j = 1; j < 7; j++)
              arc(
                c,
                40 + j * 17,
                38 + 10 * sin(12 * t + j),
                16,
                -PI,
                PI,
                ink,
                6,
              );
          });
        else
          pair((s) => {
            stamp(
              handset,
              128,
              8 + 33 * sin(12 * t * s),
              1.16,
              0.92 + sin(9 * t) * 0.35,
            );
            stamp(message, 130, -70, 0.58 + 0.16 * beat, 0.17);
          });
        break;
      case 9:
        if (!front)
          pair(() => {
            stamp(clock, 103, -25, 1.28, 0.1, t * 2);
            dust(c, t);
          });
        else
          pair((s) => {
            stamp(rice, 110, 51 - 17 * abs(sin(8 * PI * t)), 0.89, 0.22 * s);
            line(c, [148, -36, 127, 24 - 16 * abs(sin(8 * PI * t))], ink, 9);
            line(c, [148, -36, 127, 24 - 16 * abs(sin(8 * PI * t))], lemon, 4);
          });
        break;
      case 11:
        if (!front)
          pair(() => {
            stamp(spark, 112, -46, 1.42, 0.23);
            discharge(c, 22, -102, 156, -69, t);
          });
        else {
          pair(() => {
            shape(c, "M110 46 V2 H160 V46 L145 58 V76 H124 V57Z", peach);
            for (const x of [121, 148]) line(c, [x, 2, x, -21], ink, 9);
          });
          discharge(c, -115, 44, 115, 44, t);
        }
        break;
      case 12:
        if (!front)
          pair(() => {
            tentacle(c, 169, -58, -57, "#b890ee", t);
            stamp(cloud, 113, -67, 1.04, 0.18);
          });
        else
          pair(() => {
            for (let j = 0; j < 4; j++) {
              const f = (t * 1.27 + j / 4) % 1;
              stamp(
                bead,
                181 - f * 123,
                -52 + 118 * f,
                0.69 - 0.26 * f,
                0,
                24,
                ice,
              );
            }
          });
        break;
      case 13:
        if (!front) {
          stamp(message, -110, -34, 1.5, -0.24);
          stamp(message, -57, 31, 1, 0.12);
          stamp(message, 0, -94 + 72 * t, 0.65, 0.18);
        } else {
          for (let j = 0; j < 3; j++) {
            const u = (t * 1.6 + j / 3) % 1;
            stamp(bead, 92 + 58 * u, 48 - u * 113, 1 - u * 0.5, u * 2, 17);
          }
          stamp(fish, 123, 38 - 67 * hit, 0.74, hit * 1.5);
        }
        break;
      case 14:
        if (!front) {
          stamp(umbrella, 122, -40, 1.74, -0.61 + hit * 0.99, ice);
          stamp(wave, 134, 28, 1.76, 0.2);
        } else {
          stamp(wave, -108, 64 - 33 * hit, 1.6 + hit * 0.56, -0.11);
          dust(c, t);
        }
        break;
      case 15:
        if (!front)
          pair(() => {
            stamp(
              bell,
              109 - 33 * hit,
              -36 + 16 * hit,
              1.16,
              -0.18 - 0.5 * hit,
              sin(24 * t),
            );
            crest(c, t, lemon);
          });
        else pair(() => stamp(wave, 116, 51 + 13 * sin(14 * t), 1.15, 0.08));
        break;
      case 16:
        if (!front) {
          for (let j = -3; j <= 3; j++)
            stamp(
              icicle,
              46 * j,
              -55 + 37 * abs(j / 3) - 42 * hit,
              1.15,
              0.24 * j,
            );
        } else
          pair(() => {
            for (let j = 0; j < 3; j++)
              stamp(
                icicle,
                70 + 42 * j,
                68 - 31 * j * hit,
                1.03 + 0.21 * sin(j),
                -0.28 + 0.23 * cos(j + t * 9),
              );
          });
        break;
      case 17:
        if (!front)
          pair(() => {
            stamp(storm, 107, -48, 1.12, 0.26, t);
            discharge(c, 121, -31, 169, 64, t);
          });
        else {
          stamp(bead, 77, 9 - 79 * t, 0.84, 0, 18);
          stamp(spark, -139, 19, 1.56 * hit, -0.3);
          stamp(spark, 130, 27, 1.25 * hit, 0.3);
        }
        break;
      case 18:
        if (!front)
          pair(() => {
            stamp(cloud, 115, -36, 1.33, 0.13);
            stamp(cloud, 160, 35, 1, -0.42);
          });
        else {
          stamp(whale, -83 - 57 * hit, 43 - 78 * hit, 1.13 * pop(3 * t), -0.16);
          stamp(cloud, 51, 65, 1.37, 0.06);
          stamp(heart, 118, 18 - 43 * hit, 0.65, 0.28);
        }
        break;
      case 19:
        if (!front)
          pair(() => {
            shape(c, "M103 -75 H169 V-16 M169 15 V76 H98", null, white, 10);
            flare(c, 145, -65, 2 * hit, t);
          });
        else {
          stamp(photo, -124, 27 - 29 * hit, 1.09, -0.3);
          stamp(photo, 115, 2 + 33 * hit, 1.21, 0.22);
          flare(c, 104, -32, 1.51, t);
        }
        break;
      case 20:
        if (!front) {
          stamp(umbrella, 16, -72, 2 + hit * 0.49, 0.27, peach);
          pair(() => stamp(cloud, 127, 15, 1.27, 0.31));
        } else
          pair(() => {
            stamp(rice, 105, 28 - 49 * abs(sin(2 * PI * t)), 1.05, 0.22);
            impact(c, 111, 61, 0.69 * hit, t);
          });
        break;
      case 25:
        if (!front)
          pair(() => {
            for (let i = 0; i < 12; i++) {
              let x = 50 + ((i * 18 + t * 440) % 168),
                y = -95 + ((i * 41) % 170);
              c.fillStyle = i % 2 ? mint : white;
              c.fillRect(x, y, 9 + 10 * triple, 9 + 10 * triple);
            }
          });
        else {
          stamp(leaf, -109 + 44 * triple, 23, 0.96, -0.41);
          stamp(cloud, 145 - 50 * triple, 18, 1.27 * triple, 0.31);
          caption(c, "!", 159, -49, 33 + 20 * triple, lemon);
        }
        break;
      case 26:
        if (!front)
          pair(() =>
            stamp(umbrella, 131, -4, 1 + hit * 0.88, 1.3 - 0.2 * hit, lemon),
          );
        else {
          stamp(mitten, -128 + 25 * triple, 39 - 31 * triple, 0.72, 1.2);
          impact(c, 116, 38, 0.74 * hit, t);
        }
        break;
      case 27:
        if (!front) pair(() => crest(c, t, "#ff9049"));
        else {
          caption(
            c,
            String(Math.max(1, 3 - Math.floor(t * 4))),
            -130,
            6,
            83,
            lemon,
          );
          stamp(carrot, 123, 145 * t - 98, 0.94, -0.2 + t * 0.81);
          flare(c, 88, 40, 0.83, t);
        }
        break;
      case 28:
        if (!front) {
          meteor(c, t, icicle, 11);
          stamp(wave, -120, 27, 1.83, -0.2);
        } else {
          stamp(leaf, 97, 43, 1.52, 0.28);
          stamp(icicle, -107 - 56 * hit, 26 + 27 * hit, 0.97, hit * 2);
        }
        break;
      case 29:
        if (!front) {
          stamp(spark, -116, -6, 1.68, -0.4);
          discharge(c, 19, -105, 163, 28, t);
        } else {
          impact(c, 153, -31, 1.21 * hit, t);
          stamp(mitten, 94 + 56 * hit, 48 - 41 * hit, 0.65 + hit * 0.91, 1.02);
          discharge(c, -74, 67, -174, 9, t);
        }
        break;
      case 33:
        if (!front) stamp(clock, 0, -2, 3.18, 0, t);
        else {
          swirl(c, t, 151, glow);
          stamp(fish, 140 * cos(6.28 * t), 65 * sin(6.28 * t), 0.89, t * 6.28);
        }
        break;
      case 34:
        if (!front)
          pair(() => {
            for (let i = 0; i < 4; i++)
              arc(
                c,
                43,
                0,
                92 + i * 12,
                -0.98 + 0.34 * hit,
                0.94,
                glow,
                9,
                0.83,
              );
          });
        else {
          swirl(c, t, 121, peach);
          stamp(bead, 126, 29 - 51 * hit, 1.14, t * 5, 24, "#ffa057");
          stamp(bead, -124, 37 - 54 * t, 0.96, -t * 3, 23, lemon);
        }
        break;
      case 35:
        if (!front)
          pair(() => {
            shape(
              c,
              "M182 -126 L145 -120 L123 115 L178 120Z",
              "#6356ba",
              white,
            );
            stamp(spark, 162, 1, 0.72, 0.12);
          });
        else
          pair(() => {
            discharge(c, 47, 16, 161 - 36 * hit, -41, t);
            discharge(c, 43, 32, 163, 37, t);
          });
        break;
      case 36:
        if (!front) {
          pair(() => stamp(cloud, 133, 25, 1.48, 0.25));
          meteor(c, t, drop, 8);
        } else
          pair((s) => {
            const f = sin(16 * t * s);
            stamp(paw, 99 + 17 * f, 27 + 19 * f, 0.86 + 0.19 * f, 0.45, false);
            stamp(heart, 153, -40 + 17 * f, 0.53, 0.32);
          });
        break;
      case 37:
        if (!front)
          pair(() =>
            stamp(
              screen,
              124 - hit * 46,
              -8,
              1.83 + hit * 0.29,
              0.37 - hit * 0.46,
            ),
          );
        else {
          stamp(wall, -122, 29, 0.9, 0.14);
          stamp(wall, 131, 36, 0.86, -0.2);
          impact(c, -42, 66, 0.72 * hit, t);
        }
        break;
      case 38:
        if (!front)
          pair(() => {
            stamp(wall, 115, -17, 1.17, -0.22);
            dust(c, t);
          });
        else {
          stamp(umbrella, 142 - 36 * hit, 21, 0.36 + hit * 1.2, 0.79);
          stamp(paw, -135, 35, 0.65, 0.34, false);
        }
        break;
      case 41:
        if (!front)
          pair((s) => {
            caption(c, s > 0 ? "+" : "−", 121, -44, 72, s > 0 ? peach : ice);
            discharge(c, 113, -71, 178, 55, t);
          });
        else
          pair((s) => {
            stamp(claw, 76 + 82 * hit, 32 - 41 * hit, 1.27, -0.79 * s * hit);
            discharge(c, 28, 51, 81 + 80 * hit, 41 - 30 * hit, t);
          });
        break;
      case 42:
        if (!front) rainbow(c, -164, 37, 154, 35, 242 * pop(t * 4));
        else
          pair(() => {
            stamp(cloud, 142, 29 + 13 * sin(t * 14), 0.94, 0.06);
            flare(c, 112, -27, 1.16, t);
          });
        break;
      case 43:
        if (!front)
          pair(() => {
            crest(c, t, peach);
            stamp(handset, 133, -54, 0.86, -0.4);
          });
        else
          pair(() =>
            stamp(
              screen,
              169 - hit * 81,
              16,
              1.14,
              0.7 - hit * 0.98,
              "#fb71ad",
            ),
          );
        break;
      case 44:
        if (!front)
          pair(() => stamp(umbrella, 97, -46, 1.49 + 0.45 * hit, 0.48, ice));
        else {
          stamp(carrot, -128, 37 - 53 * hit, 1.08, 0.51);
          stamp(cloud, 124, 28, 1.11, -0.07);
        }
        break;
      case 45:
        if (!front) pair(() => stamp(clock, 104, -31, 1.28, 0.31, t * 3));
        else {
          for (let i = 0; i < 3; i++)
            stamp(
              paw,
              (i - 1) * 116,
              (i === 1 ? 62 : 35) - 21 * abs(sin(t * 3 * PI + i)),
              0.6,
              0.31,
              false,
            );
          caption(
            c,
            String(1 + Math.min(2, Math.floor(t * 3))),
            128,
            -58,
            54,
            lemon,
          );
        }
        break;
      case 46:
        if (!front) meteor(c, t, icicle, 12);
        else {
          pair(() =>
            stamp(
              bead,
              167 - 57 * triple,
              -13 - triple * 29,
              1.23,
              t * 7,
              25,
              "#d47d5c",
            ),
          );
          stamp(rice, 112, 53, 1.13, 0.22);
          impact(c, -118, 45, 0.74 * triple, t);
        }
        break;
      case 48:
        if (!front) {
          stamp(moon, 103, -39, 1.85, -0.19);
          stamp(cloud, -111, 8, 1.26, 0.17);
        } else {
          pair(() => stamp(cloud, 98, 54, 0.96, 0.14));
          flare(c, 137 - 55 * t, -65 + 72 * t, 1.84, t);
          stamp(heart, -135, 3, 0.73, -0.36);
        }
        break;
      case 49:
        if (!front)
          pair(() => tentacle(c, 162 - 46 * hit, -84, -69, "#f47c64", t));
        else
          pair(() => tentacle(c, 173 - 92 * hit, 29 - 48 * hit, 22, peach, t));
        break;
      case 50:
        if (!front) {
          stamp(wave, -129, 27, 1.75, 0.07);
          stamp(wave, 104, 4, 2.18, 0.12);
          meteor(c, t, drop);
        } else {
          stamp(feather, -131 + 23 * hit, 45 - 81 * hit, 0.87, -0.21);
          stamp(fish, 129, 21 + 26 * beat, 1, 0.17 + beat);
        }
        break;
      case 51:
        if (!front)
          pair(() => {
            for (let i = 0; i < 3; i++)
              stamp(bamboo, 87 + i * 23, 8 - i * 21, 1.38, 0.31 + i * 0.17);
          });
        else {
          stamp(tooth, 121, 9 + 26 * triple, 0.91, -0.32);
          stamp(bamboo, -111, 39, 1.18, 1.35);
          dust(c, t);
        }
        break;
      case 52:
        if (!front) {
          arc(
            c,
            0,
            12,
            141,
            PI * 0.95,
            PI * (1 + 1.11 * pop(2 * t)),
            lemon,
            12,
            0.88,
          );
          stamp(tooth, -131, 28, 0.94, -0.38);
        } else {
          stamp(paw, 138, 53 - 96 * hit, 0.97, -0.9, false);
          impact(c, -138, 56, 0.78 * hit, t);
        }
        break;
      case 53:
        if (!front) {
          stamp(leaf, -131, 11, 1.61, -0.6);
          shape(
            c,
            "M96 46 Q148 5 115 -86 Q108 -103 127 -112 Q164 -110 162 -78 Q181 -2 114 63Z",
            "#ffa23a",
          );
          for (let i = 0; i < 3; i++)
            line(c, [132, i * 20 - 75, 157, i * 20 - 76], ink, 7);
        } else
          pair(() => {
            stamp(eye, 115, 16 * beat, 0.74, -0.22);
            stamp(leaf, 123, 54, 0.94, -0.26);
          });
        break;
      case 54:
        if (!front) pair(() => stamp(wall, 118, 14, 1.48, 0.13));
        else
          pair(() => {
            stamp(tooth, 116, -67 + 57 * hit, 1.12, PI);
            stamp(tooth, 116, 77 - 45 * hit, 1.13);
            impact(c, 150, 16, 0.6 * hit, t);
          });
        break;
      case 55:
        if (!front)
          pair(() => {
            dust(c, t);
            stamp(leaf, 119, -9, 1.18, 0.5);
          });
        else
          place(c, -31 * hit, 55, 0.22 * hit - 0.09, 1, () => {
            c.scale(3.6 - 1.42 * hit, 0.97);
            stamp(carrot, 0, 0, 1, PI * 0.5);
          });
        break;
      case 56:
        if (!front) {
          stamp(cloud, 0, -44, 3.53, 0.05, "#59497e");
          pair(() => stamp(cloud, 122, -45, 1.16, 0.23, "#433472"));
        } else
          pair(() => {
            stamp(drop, 144, 75 * t - 33, 0.71, 0.22);
            dust(c, t);
          });
        break;
      case 59:
        if (!front) pair(() => tentacle(c, 139, -75, -44, "#ef914a", t));
        else
          pair(() => {
            swirl(c, t, 119, peach);
            stamp(bead, 134 - 45 * hit, 22 - 39 * hit, 1.07, t * 10, 24, rose);
          });
        break;
      case 61:
        if (!front) {
          stamp(cloud, 2, -97, 1.73, 0.06);
          pair(() => line(c, [16, -88, 119, 45], ink, 10));
        } else
          pair((s) => {
            stamp(
              paw,
              113 + 20 * s * sin(t * 11),
              48 - 52 * hit,
              0.92,
              0.6,
              false,
            );
            impact(c, 144, -46, 0.62 * hit, t);
          });
        break;
      case 62:
        if (!front) {
          pair(() => stamp(wave, 106, 43, 1.43, 0.11));
          meteor(c, t, drop);
        } else
          for (let j = 0; j < 3; j++)
            stamp(
              bamboo,
              j === 2 ? 125 : -150 + 45 * j,
              j === 2 ? 53 - 97 * hit : 44 - 19 * triple,
              0.85 + j * 0.11,
              j * 0.61 - 0.5,
              String(j + 5),
            );
        break;
      case 64:
        if (!front)
          pair(() => {
            stamp(clock, 113, -19, 1.17, 0.21, 0.25);
            crest(c, t, mint);
          });
        else
          pair(() => {
            stamp(cloud, 101, 55, 1.12, 0.04);
            stamp(heart, 145, 18 - 65 * beat, 0.64, 0.22);
          });
        break;
      case 65:
        if (!front) {
          stamp(wall, 114, -29, 1.59, 0.26);
          stamp(wave, -131, -5, 1.34, -0.13);
        } else {
          stamp(wave, 132, 20, 1.21, 0.23);
          stamp(claw, -146 + 20 * hit, 16, 0.81, 0.24);
          dust(c, t);
        }
        break;
      case 66:
        if (!front) {
          stamp(moon, 113, -42, 1.62, 0.2);
          stamp(wave, -133, -8, 1.58, -0.21);
        } else {
          swirl(c, t, 139, ice);
          stamp(wave, 124, 45 - 33 * abs(sin(PI * t * 2)), 1, 0.2);
        }
        break;
      case 67:
        if (!front)
          pair(() => {
            for (let i = 1; i <= 3; i++)
              stamp(bamboo, i * 32 + 40, -18 - i * 11, 1.41, 0.11 * i);
          });
        else
          pair((s) => {
            stamp(shoot, 99, 66 - 53 * abs(sin(2 * PI * t + s)), 1.08, 0.35);
            stamp(leaf, 154, 36 - 74 * beat, 0.72, 0.57 + beat);
          });
        break;
      case 68:
        if (!front) {
          meteor(c, t, drop, 9);
          pair(() => stamp(eye, 126, -17, 1.37, -0.5));
        } else
          pair((s) =>
            stamp(
              paw,
              141 - 58 * abs(sin(11 * t + s)),
              44 + 11 * sin(15 * t),
              1.02,
              -0.57,
            ),
          );
        break;
      case 69:
        if (!front) {
          swirl(c, t, 144, glow);
          pair(() => stamp(wall, 118, -39, 1.14, -0.27));
        } else
          pair(() => {
            impact(c, 128, 37, 0.99 * hit, t);
            stamp(paw, 95, 11 + 29 * hit, 1.12, -0.3);
          });
        break;
      case 70:
        if (!front)
          pair(() => {
            shape(c, "M-81 66 L149 -97 L172 -71 L-62 93Z", ink, white);
            stamp(paw, 137, -72, 0.46, 0.6);
          });
        else {
          stamp(cloud, 119, 53, 1.02, 0.13);
          caption(c, "Z", -124, 4 - 41 * t, 45, lemon);
        }
        break;
      case 71:
        if (!front)
          pair(() => {
            crest(c, t, peach);
            stamp(tooth, 145, 35, 0.76, -0.18);
          });
        else {
          stamp(message, 85 + 30 * hit, -35, 1.14, 0.17);
          caption(c, "喵", 85 + 30 * hit, -39, 28, lemon);
          stamp(paw, -115, 41, 0.8, -0.3, false);
        }
        break;
      case 72:
        if (!front) {
          stamp(wall, 97, -35, 1.43, 0.42);
          pair(() => crest(c, t, coralTone));
        } else
          pair(() => {
            stamp(claw, 168 - 77 * triple, 17 + 24 * hit, 1.33, -0.13 - triple);
            impact(c, 109, -32, 0.74 * triple, t);
          });
        break;
      case 73:
        if (!front)
          pair(() => {
            stamp(tooth, 124, -26, 1.74, PI + 0.28);
            dust(c, t);
          });
        else
          pair(() => {
            stamp(paw, 115, 62 - 76 * hit, 0.74, -0.62, false);
            impact(c, 62, 64, 0.65 * hit, t);
          });
        break;
      case 74:
        if (!front) {
          stamp(cloud, 131, -27, 1.25, 0.16);
          stamp(cloud, -118, 12, 1.46, 0.29);
          flare(c, 134, -52, 2.36, t);
        } else
          pair(() => {
            stamp(claw, 114, 53 - 17 * triple, 0.81, 0.61);
            stamp(heart, 142, -22 - 23 * hit, 0.6, 0.11);
          });
        break;
      case 76:
        if (!front)
          pair(() => {
            stamp(wall, 116, 32, 1.43, -0.22);
            stamp(leaf, 155, -33, 0.99, -0.21);
          });
        else
          pair(() =>
            stamp(carrot, 115, 43 - 66 * hit, 1.53, -0.26 + 0.21 * sin(19 * t)),
          );
        break;
    }
  c.restore();
}
const coralTone = "#ff7d5d";
