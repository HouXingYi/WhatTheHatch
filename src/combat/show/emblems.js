// Hand-inked move props. Paths are in local model space (about 36px radius).
// Draw at their actual point of contact in battle and at panel scale in a close-up.
import {
  ink,
  white,
  lemon,
  sky,
  shape,
  oval,
  mirror,
  shine,
  place,
  flare,
} from "./ink";
const { PI, sin, cos } = Math;
const coral = "#ff6655",
  blue = "#4099ee",
  dark = "#3a4484",
  green = "#46cd89",
  aqua = "#6ee5ff";
export function line(c, points, color, width) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
export function arc(c, x, y, r, lo, hi, col, w, ratio = 1) {
  if (r <= 0) return;
  c.beginPath();
  c.ellipse(x, y, r, r * ratio, 0, lo, hi);
  c.lineWidth = w;
  c.strokeStyle = col;
  c.stroke();
}
export function caption(c, str, x, y, r, fg = white, bg = ink) {
  c.save();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "1000 " + r + "px system-ui,'Microsoft YaHei',sans-serif";
  c.lineWidth = 4 + r * 0.075;
  c.strokeStyle = bg;
  c.strokeText(str, x, y);
  c.fillStyle = fg;
  c.fillText(str, x, y);
  c.restore();
}
export function umbrella(c, color = coral) {
  shape(c, "M0 -37 V29 Q0 47 -15 41 Q-21 39 -20 30", null, ink, 11);
  shape(c, "M0 -37 V29 Q0 47 -15 41 Q-21 39 -20 30", null, "#ffdd61", 5);
  shape(
    c,
    "M-49 3 C-48 -42 39 -51 49 3 Q37 -9 25 5 Q13 -9 0 5 Q-12 -9 -25 5 Q-34 -10 -49 3Z",
    color,
  );
  shape(
    c,
    "M-25 5 Q-24 -24 0 -32 Q24 -24 25 5 Q13 -9 0 5 Q-12 -9 -25 5Z",
    white,
    ink,
    3,
  );
  shape(c, "M0 -30 V1", null, color, 3);
  shine(c, -29, -17, 8);
}
export function clock(c, t, color = lemon) {
  oval(c, 0, 0, 40, 40, color);
  oval(c, 0, 0, 33, 33, "#fff9d8", ink, 2);
  for (let j = 0; j < 12; j++)
    place(c, 0, 0, (j * PI) / 6, 1, () =>
      line(c, [0, -28, 0, -(j % 3 ? 25 : 22)], ink, j % 3 ? 2 : 4),
    );
  const h = t * 2 * PI;
  line(c, [-8, -10, 0, 0, 19 * sin(h), -19 * cos(h)], ink, 5);
  oval(c, 0, 0, 5, 5, coral, ink, 2);
}
export function spark(c) {
  shape(c, "M-5 -39 L27 -39 L7 -8 L27 -8 L-15 41 L-8 7 L-27 7Z", lemon, dark);
  shape(c, "M-2 -32 L15 -32 L-15 0Z", white, null);
}
export function discharge(c, x, y, u, v, t) {
  const dx = u - x,
    dy = v - y,
    len = Math.max(1, Math.hypot(dx, dy)),
    points = [x, y];
  for (let j = 1; j < 7; j++) {
    const d =
      (j % 2 ? 1 : -1) *
      Math.min(13, len * 0.11) *
      (0.79 + 0.27 * cos(j * 45 + Math.floor(t * 29)));
    points.push(
      x + (dx * j) / 7 + (dy / len) * d,
      y + (dy * j) / 7 - (dx / len) * d,
    );
  }
  points.push(u, v);
  line(c, points, "#402789", 11);
  line(c, points, lemon, 7);
  line(c, points, white, 3);
}
export function bead(c, r = 22, hue = aqua) {
  oval(c, 0, 0, r, r, hue, ink, 3);
  arc(c, 0, 0, r * 0.72, 0.12, 1.68, "#12166451", r * 0.19);
  shine(c, -r * 0.31, -r * 0.46, r * 0.29);
}
export function cloud(c, hue = white) {
  shape(
    c,
    "M-47 5 C-49 -4 -43 -13 -32 -12 C-31 -29 -13 -35 -1 -26 C15 -38 34 -24 32 -12 C51 -16 58 11 42 17 Q33 25 19 19 Q2 31 -12 22 Q-33 30 -35 20 Q-48 21 -47 5Z",
    hue,
  );
  shape(
    c,
    "M-40 8 Q-25 19 -14 12 Q-5 23 13 11 Q34 18 46 5 Q42 23 19 16 Q5 28 -12 19 Q-30 27 -35 16Z",
    "#3e3f863a",
    null,
  );
  shine(c, -17, -22, 7);
}
export function drop(c) {
  shape(
    c,
    "M0 -30 C-5 -14 -23 -5 -19 11 C-14 35 23 28 20 4 Q17 -8 0 -30Z",
    aqua,
    "#244688",
    3,
  );
  shape(c, "M-12 12 Q-1 20 16 2 Q16 22 1 22Z", blue, null);
  shine(c, -8, 3, 6);
}
export function leaf(c, color = green) {
  shape(c, "M-28 21 Q-35 -20 33 -28 Q29 14 -4 22Z", color, "#125451", 4);
  shape(c, "M-28 21 Q-16 1 24 -19 Q7 6 -4 16Z", "#bdff82", null);
  shape(
    c,
    "M-33 28 Q-9 0 23 -18 M-12 8 L-7 -7 M-3 1 L14 3",
    null,
    "#155d45",
    3,
  );
}
export function shoot(c) {
  shape(c, "M-29 19 Q-27 -4 -4 -49 Q18 -26 29 19 Q11 40 -29 19Z", "#ffdc69");
  shape(c, "M-29 19 Q-33 -6 -15 -25 Q-9 -5 22 22 Q-4 37 -29 19Z", green);
  shape(c, "M-18 26 Q12 7 20 -18 Q37 1 29 20 Q9 35 -18 26Z", "#a8e75a");
  shape(
    c,
    "M-10 -31 Q-4 -55 -15 -59 Q6 -57 2 -37 Q13 -55 21 -46 Q9 -44 8 -28",
    green,
  );
}
export function carrot(c) {
  shape(
    c,
    "M-19 -16 Q-15 -30 -3 -18 Q-14 -31 -7 -43 Q5 -54 9 -27 Q21 -45 28 -32 Q32 -22 11 -12Z",
    green,
  );
  shape(c, "M-19 7 Q-28 -20 -4 -20 Q24 -22 19 1 L7 41 Q1 53 -5 43Z", "#ff792f");
  shape(c, "M-17 -2 L-5 -2 M17 10 L6 10 M-7 26 L0 26", null, "#ab3823", 3);
  shine(c, -5, -12, 6);
}
export function bamboo(c, n) {
  shape(c, "M-17 27 V-32 H17 V27 Q-2 39 -17 27Z", "#83cc50");
  shape(c, "M-12 -30 V26 H-5 V-30Z", lemon, null);
  shape(c, "M-16 18 Q0 25 16 18", null, "#32533d", 3);
  oval(c, 0, -31, 17, 7, "#ffeb73", ink, 3);
  oval(c, 0, -31, 10, 4, "#645428", null);
  if (n) caption(c, n, 0, -2, 22);
}
export function screen(c, frame = "#5559a5") {
  shape(
    c,
    "M-24 -32 Q-24 -41 -15 -41 H16 Q24 -41 24 -32 V32 Q24 41 16 41 H-16 Q-24 41 -24 32Z",
    frame,
  );
  shape(c, "M-17 -30 H17 V26 H-17Z", aqua, ink, 2);
  shape(c, "M-15 -28 H12 L-15 7Z", sky, null);
  oval(c, 0, 33, 4, 3, white, null);
}
export function handset(c) {
  shape(
    c,
    "M-40 -16 Q-37 -30 -17 -28 L-12 -4 L-22 0 Q-11 16 18 7 L17 -5 L37 -15 Q51 3 40 15 Q23 29 -7 24 Q-43 11 -40 -16Z",
    coral,
  );
  shape(c, "M-18 -28 L-11 -5 M19 -5 L38 -14", null, ink, 7);
  shine(c, -30, -18, 6);
}
export function rice(c) {
  for (let j = -2; j <= 2; j++)
    oval(c, j * 13, abs(j) * 8 - 19, 13, 12, white, white);
  shape(c, "M-37 -5 H37 Q31 29 5 26 V32 H-6 V26 Q-33 28 -37 -5Z", "#ff7777");
  shape(c, "M-33 3 H32 Q23 20 8 21 H-11 Q-26 20 -33 3Z", white, null);
  shape(c, "M-14 7 L-3 15 L10 7", null, blue, 4);
}
const abs = Math.abs;
export function eye(c) {
  oval(c, 0, 0, 16, 22, ink, ink);
  oval(c, -2, -1, 9, 11, white, null);
  oval(c, -2, -1, 4, 6, ink, null);
  shine(c, -5, -5, 3);
}
export function photo(c) {
  shape(c, "M-33 -37 H33 V42 H-33Z", white);
  shape(c, "M-27 -31 H27 V23 H-27Z", aqua, ink, 2);
  place(c, 0, 3, 0.06, 0.53, () => shoot(c));
  line(c, [-12, 32, 16, 32], "#ddb58f", 4);
}
export function tooth(c) {
  shape(
    c,
    "M0 -28 C34 -44 32 -9 19 12 Q11 38 0 15 Q-11 38 -19 12 C-32 -9 -34 -44 0 -28Z",
    white,
  );
  shape(c, "M-18 -16 Q-19 -25 -7 -23", null, "#9fddff", 5);
}
export function fish(c) {
  shape(c, "M24 0 L40 -17 Q48 0 40 17Z", lemon);
  oval(c, 0, 0, 27, 18, "#ff9566");
  shape(c, "M-7 -14 Q1 -1 -7 15", null, white, 6);
  oval(c, -16, -3, 3, 4, ink, null);
  shine(c, 8, -10, 7);
}
export function message(c) {
  shape(
    c,
    "M-35 -20 Q-35 -26 -27 -26 H23 Q35 -26 35 -18 V13 Q35 20 24 20 H7 L-14 34 L-10 20 H-25 Q-35 20 -35 8Z",
    white,
  );
  for (const x of [-16, 0, 16]) oval(c, x, -4, 5, 5, blue, null);
}
export function icicle(c) {
  shape(
    c,
    "M-29 -14 L-4 -38 L23 -30 L32 4 L18 31 L-18 35 L-31 10Z",
    aqua,
    "#235baa",
  );
  shape(c, "M-29 -14 L23 -30 L6 -6 L-13 11 L-18 31Z", sky, null);
  shape(c, "M-13 12 L30 4 L18 29Z", "#55b6dd", null);
  shine(c, -5, -14, 10);
}
export function moon(c) {
  shape(
    c,
    "M-2 -41 C-37 -7 -5 27 35 7 C18 59 -56 45 -42 -15 Q-27 -42 -2 -41Z",
    lemon,
  );
  shape(c, "M-37 -10 Q-39 32 24 16 Q-25 61 -37 -10Z", "#ffaf45", null);
  flare(c, 16, -17, 0.76, 0);
}
export function mitten(c, tone = "#ed3956") {
  shape(
    c,
    "M9 29 H-19 V15 Q-37 12 -34 -3 Q-40 -40 -13 -40 H13 Q33 -40 28 -16 Q44 -15 35 6 Q32 13 19 13 V29Z",
    tone,
  );
  shape(c, "M30 -14 Q8 -15 8 -3 Q8 4 25 4 M-26 9 Q-11 18 11 10", null, ink, 3);
  shape(c, "M-23 18 H20 V33 H-23Z", white);
  shine(c, -11, -27, 12);
}
export function claw(c) {
  shape(
    c,
    "M-24 19 Q-44 -23 -13 -35 L4 -7 L19 -33 Q43 -11 22 20 Q4 38 -24 19Z",
    coral,
  );
  shape(c, "M-27 11 Q-5 30 23 7 Q18 36 -14 22Z", "#a1404b", null);
  shine(c, -19, -12, 6);
}
export function wall(c) {
  shape(c, "M-37 -3 L0 -29 L38 -7 L35 31 H-35Z", "#ffc455");
  shape(c, "M-43 -1 L0 -37 L44 -2 L35 8 L0 -20 L-34 9Z", coral);
  shape(c, "M-17 29 V9 Q-16 -16 9 4 Q13 9 13 29Z", "#905789");
  oval(c, 23, 14, 8, 9, aqua, ink, 3);
}
export function wave(c) {
  shape(
    c,
    "M-55 26 C-29 21 -31 -27 6 -33 C43 -39 53 -6 27 3 Q37 -15 14 -11 C1 -10 8 16 51 28 Q-3 39 -55 26Z",
    blue,
    "#25498f",
    3,
  );
  shape(
    c,
    "M-45 24 C-21 13 -18 -19 8 -25 Q34 -30 39 -13 Q21 -26 8 -14 C-19 11 15 24 39 27Z",
    aqua,
    null,
  );
  shape(
    c,
    "M-28 -4 C-20 -41 17 -47 30 -35 Q50 -31 48 -11 Q50 0 27 4 Q34 -15 15 -10 Q5 -7 3 -15 Q-9 -7 -16 -17Z",
    white,
    "#25498f",
    3,
  );
}
export function whale(c) {
  shape(
    c,
    "M-39 10 C-50 -21 -8 -34 13 -11 Q36 9 28 -14 L16 -27 Q23 -39 32 -25 Q48 -43 53 -21 L42 -13 C46 30 -19 47 -39 10Z",
    aqua,
  );
  shape(c, "M-34 8 Q-13 26 24 13 C14 29 -22 38 -34 8Z", white, null);
  oval(c, -16, -5, 4, 5, ink, null);
  shine(c, -4, -14, 7);
  oval(c, -22, 2, 5, 2, "#ff929c", null);
}
export function feather(c) {
  shape(
    c,
    "M-8 35 Q-37 13 -19 -8 L-13 -4 L-15 -19 Q-7 -39 23 -50 Q34 -19 19 -7 L7 -5 L17 0 Q13 24 -8 35Z",
    lemon,
    "#512f6d",
    4,
  );
  shape(c, "M-17 46 L17 -37", null, "#cd703e", 4);
  shine(c, 9, -29, 7);
}
export function fire(c) {
  shape(
    c,
    "M-18 30 Q-41 24 -28 -17 L-19 -6 Q0 -30 -6 -55 Q16 -41 14 -8 L26 -25 Q44 9 17 30 Q-1 42 -18 30Z",
    "#fa4023",
    "#d63b24",
    3,
  );
  shape(c, "M-10 29 Q-27 10 -5 -18 Q-3 4 1 6 L12 -5 Q27 28 1 32Z", lemon, null);
  oval(c, 3, 21, 6, 8, white, null);
}
