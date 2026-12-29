import { profiles } from "../combat/profiles";

// Archive skill demonstrations use each creature’s battle palette and mechanic.
// All points are relative to the feet and expressed in model units.
export function flourish(
  c: CanvasRenderingContext2D,
  id: string,
  x: number,
  y: number,
  size: number,
  age: number,
) {
  if (age <= 0.12 || age >= 1.74) return;
  const q = (age - 0.12) / 1.62,
    [role, offset, ink] = profiles[id];
  const { sin, cos, PI } = Math,
    tau = 2 * PI,
    light = "#fffedd";
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.lineCap = "round";
  c.lineJoin = "round";
  c.globalAlpha = sin(q * PI);
  c.shadowColor = ink;
  c.shadowBlur = size * 0.074;
  function line(
    px: number,
    py: number,
    tx: number,
    ty: number,
    w: number,
    color = ink,
  ) {
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(tx, ty);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  function ring(
    px: number,
    py: number,
    r: number,
    k: number,
    color = ink,
    w = 0.063,
    start = 0,
    end = tau,
  ) {
    c.beginPath();
    c.ellipse(px, py, r, r * k, 0, start, end);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  switch (role) {
    case 0:
    case 8:
    case 13: {
      for (let i = 0; i < 4; i++) {
        const a = i * PI + q * (role === 8 ? -10 : 10);
        const r = role === 0 ? 0.64 + q * 1.67 : 1.64 + 0.32 * sin(a);
        ring(0, -0.2 - i * 0.43, r, 0.24, ink, 0.087, a, a + 2.27);
        ring(0, -0.24 - i * 0.43, r, 0.24, light, 0.034, a, a + 2.05);
      }
      break;
    }
    case 2:
    case 10:
    case 12: {
      const r = 1.44 + q * 0.39;
      ring(0, -1.16, r, 1, ink, 0.069);
      ring(0, -1.16, r - 0.05, 1, light, 0.028);
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8 + q * 0.56;
        const u = cos(a) * r,
          v = sin(a) * r - 1.16;
        line(u - 0.09, v, u + 0.09, v, 0.061, light);
        line(u, v - 0.09, u, v + 0.09, 0.062, light);
      }
      break;
    }
    case 3:
    case 6:
    case 9: {
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const j = (q * 1.6 + i * 0.13) % 1;
          const u = sign * (0.5 + 0.21 * i),
            v = -0.19 - 2.24 * j;
          const a = role === 9 ? 0 : sign * (0.39 + offset * 0.03);
          line(u + a, v - 0.41, u, v, 0.103);
          line(u + a, v - 0.42, u, v, 0.049, light);
        }
      }
      break;
    }
    case 1:
    case 4:
    case 5: {
      ring(0, 0, 0.3 + 2.45 * q, 0.23, light, 0.124 * (1 - q));
      for (let i = 0; i < 20; i++) {
        const a = i * 2.39996,
          u = cos(a) * 2.43 * q,
          v = sin(a) * q * 0.59 - 4 * q * (1 - q) * (0.46 + 0.91 * (i % 3));
        line(u * 0.88, v + 0.16, u, v, 0.064);
        line(u * 0.88, v + 0.16, u, v, 0.028, light);
      }
      break;
    }
    case 7:
    case 11:
      for (let i = 0; i < 3; i++) {
        const a = q * 8 + (i * tau) / 3,
          u = cos(a) * 1.66,
          v = -1.17 + sin(a) * 1.37;
        ring(u, v, 0.131, 1, ink, 0.213);
        ring(u, v, 0.236, 1, light, 0.032);
        ring(u - 0.06, v - 0.06, 0.029, 1, light, 0.048);
      }
  }
  c.restore();
}
