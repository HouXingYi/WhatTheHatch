// Persistent field mechanics can outlive their owner. Read the actual marks,
// project onto the combat floor, and never advance a separate effect clock.
import { shape, oval, place, white, lemon, clamp, flare } from "./ink";
import {
  arc,
  line,
  clock,
  icicle,
  cloud,
  bead,
  leaf,
  shoot,
  wave,
  spark,
  discharge,
  drop,
  caption,
} from "./emblems";
import { paw, storm } from "./role-flourish";
import { eruption } from "./myth";
const { sin, cos, PI, hypot, atan2 } = Math;
const cyan = "#8cf6ff",
  purple = "#6037aa",
  red = "#cb3445";
const full = 2 * PI;
const origin = { x: 0, y: 0 };
function ribbon(c, z, t, tilt) {
  const dx = z.to.x - z.x,
    dy = z.to.y - z.y,
    len = hypot(dx, dy),
    k = z.kind;
  c.save();
  c.scale(1, tilt);
  c.rotate(atan2(dy, dx));
  const path = [0, 0, len, 0],
    width = z.r * 2;
  if (k === "net") {
    line(c, path, purple, 13);
    discharge(c, 0, -6, len, -6, t);
    for (const d of [0, len]) place(c, d, 0, 0, 0.67, () => spark(c));
  } else {
    const tint =
      k === "tideway" ? "#169ad7" : k === "snow" ? "#83efff" : "#32d37c";
    c.globalAlpha *= 0.26;
    line(c, path, tint, width);
    c.globalAlpha /= 0.26;
    for (const j of [-1, 1]) {
      const linePath = [0, j * z.r, len, j * z.r];
      line(c, linePath, tint, 7);
      line(c, linePath, white, 2);
    }
    if (k === "fern") {
      for (let j = 0; j < 9; j++)
        place(
          c,
          (j / 8) * len,
          sin(j * 7.6) * z.r * 0.7,
          j * 0.7 + sin(t * 11 + j) * 0.19,
          0.45,
          () => leaf(c),
        );
    } else if (k === "snow") {
      for (let j = 0; j < 13; j++)
        place(
          c,
          (j / 12) * len,
          (j % 2 ? 1 : -1) * (z.r - 7),
          0.26 * sin(j * 19),
          0.37,
          () => icicle(c),
        );
      for (let j = 0; j < 7; j++) {
        const x = ((j / 7 + t) % 1) * len,
          y = sin(j * 2.4) * z.r * 0.53;
        line(c, [x - 18, y, x + 15, y + 4], white, 5);
      }
    } else {
      for (let j = 0; j < 6; j++)
        place(c, ((j / 6 + t) % 1) * len, j % 2 ? -21 : 21, 0, 0.87, () => {
          shape(c, "M-16 -13 L7 0 L-16 13", null, "#0964c9", 14);
          shape(c, "M-16 -13 L7 0 L-16 13", null, white, 6);
        });
    }
  }
  c.restore();
}
function timing(c, z, t, tilt) {
  const q = clamp((t - z.at) / (z.trigger - z.at)),
    r = z.r;
  const color = z.p.side ? red : "#077877";
  const urgent = q > 0.67;
  oval(c, 0, 0, r, r * tilt, urgent ? "#ff7a4b42" : "#ffe09525", color, 5);
  oval(c, 0, 0, r * (1 - q), r * tilt * (1 - q), null, white, 4);
  if (z.kind === "hail") {
    place(c, 0, -z.z * cos(0.73), q * 5, 0.43, () => bead(c, 24, "#bc7762"));
    return;
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 0.5 * PI + 0.12 * sin(t * 12);
    place(
      c,
      cos(a) * r,
      sin(a) * r * tilt,
      atan2(sin(a) * tilt, cos(a)),
      0.93,
      () => shape(c, "M-9 0 L10 -8 L10 8Z", lemon, color, 3),
    );
  }
  if (z.kind === "vent") {
    for (let i = 0; i < 7; i++) {
      const a = (i * full) / 7,
        sz = q * r;
      const pts = [
        0,
        0,
        0.42 * sz * cos(a - 0.28),
        tilt * 0.42 * sz * sin(a - 0.28),
        sz * cos(a),
        sz * tilt * sin(a),
      ];
      line(c, pts, red, 8);
      line(c, pts, lemon, 3);
    }
  } else if (z.kind === "bolt") {
    place(c, -14, -39, 0.1, 0.61, () => storm(c, t));
  } else if (z.kind === "shoot") {
    place(c, 0, -q * 8, 0.16 * sin(t * 36), q * 0.6, () => shoot(c));
  }
}
export function marks(api, w) {
  const { X, Y, c, P } = api,
    tilt = sin(P),
    t = w.t;
  for (const z of w.zones) {
    const age = t - z.at,
      q = clamp(age / (z.end - z.at)),
      r = z.r;
    const x = X(z),
      y = Y(z);
    c.save();
    c.lineCap = c.lineJoin = "round";
    if ((z.to && z.kind !== "wafer") || z.kind === "ink") {
      c.beginPath();
      c.ellipse(X(origin), Y(origin), w.r, w.r * w.aspect * tilt, 0, 0, full);
      c.clip();
    }
    c.translate(x, y);
    c.globalAlpha *= clamp(0.25 + age * 11);
    if (z.kind === "wafer") {
      // A real waist-high wall should occlude the correct side of the fighters.
      for (let j = 0; j < 7; j++) {
        const f = j / 6,
          xx = z.x + (z.to.x - z.x) * f,
          yy = z.y + (z.to.y - z.y) * f;
        const scale = clamp(age * 8 - 0.55 * f);
        api.R3.draw(
          "iceberg",
          xx,
          17 * scale,
          yy,
          19,
          j + 0.09 * sin(age * 8 + j),
          1.46 * scale,
          0,
          0,
          t,
          w.r,
        );
      }
    } else if (z.to) ribbon(c, z, t, tilt);
    else if (z.trigger > z.at) timing(c, z, t, tilt);
    else
      switch (z.kind) {
        case "ice":
          oval(c, 0, 0, r, r * 0.32, "#47206149", null);
          api.R3.draw("scoop", z.x, r, z.y, r, z.angle, 1, age * 13);
          break;
        case "puff":
          for (let j = 0; j < 5; j++) {
            const a = z.angle + PI + sin(j * 12) * 0.23;
            const shift = j * r * 0.64;
            const d = r * (0.9 - 0.123 * j);
            c.fillStyle = "#339aac";
            c.fillRect(
              shift * cos(a) - d,
              shift * sin(a) * tilt - d - 12,
              2 * d,
              2 * d,
            );
            c.fillStyle = j % 2 ? cyan : white;
            c.fillRect(
              shift * cos(a) - d + 4,
              shift * sin(a) * tilt - d - 8,
              2 * d - 8,
              2 * d - 8,
            );
          }
          break;
        case "droplet":
          line(
            c,
            [0, -9, -28 * cos(z.angle), -9 - 28 * sin(z.angle) * tilt],
            cyan,
            8,
          );
          place(c, 0, -10, z.angle + PI * 0.5, 0.58, () => drop(c));
          break;
        case "bamboo":
          api.R3.draw("reed", z.x, 22, z.y, 22, z.angle + age * 12, 1, 0.18);
          caption(c, String(5 + z.index), 0, -16, 19);
          break;
        case "brake":
          oval(c, 0, 0, r, r * tilt, "#ffc34158", "#834037", 4);
          place(c, 0, -17, 0, 0.81, () => clock(c, t));
          break;
        case "paw":
          oval(c, 0, 0, r, r * tilt, "#baffd765", "#05806a", 6);
          place(c, 0, -5, 0.12, 0.55, () => paw(c, false));
          flare(c, 19, -21, 0.53 + 0.21 * sin(t * 16), t);
          break;
        case "moon":
          for (let j = 0; j < 2; j++) {
            arc(
              c,
              0,
              0,
              r * 0.95,
              PI * 0.12,
              PI * 0.98,
              j ? white : cyan,
              j ? 4 : 14,
              tilt,
            );
            arc(
              c,
              0,
              0,
              r,
              PI * 1.12,
              PI * 1.98,
              j ? lemon : "#6540d7",
              j ? 5 : 11,
              tilt,
            );
          }
          if (q < 0.51) place(c, -r * 0.53, -18, 0, 0.52, () => wave(c));
          break;
        case "ink":
          oval(c, 0, 0, r, r * tilt, "#37235d45", "#3a316e", 6);
          for (let j = 0; j < 7; j++) {
            const a = (j * full) / 7 + t * 0.63;
            const dx = r * cos(a),
              dy = r * sin(a) * tilt;
            place(c, dx, dy, 0.04, 0.46, () => cloud(c, "#766598"));
            flare(c, dx, dy, 0.46, a);
          }
          break;
      }
    c.restore();
  }
  for (const f of w.effects) {
    const slot = f.p.card.slot;
    // A vent has a vertical jet; the final smaller horizontal quake is separate.
    if (
      f.type !== "blast" ||
      (slot === 77 && f.r > 120) ||
      ![77, 17, 67].includes(slot)
    )
      continue;
    c.save();
    c.globalAlpha *= clamp((f.at + f.d - t) * 9);
    eruption(c, X(f), Y(f), clamp((t - f.at) / f.d), f.r, slot);
    c.restore();
  }
}
