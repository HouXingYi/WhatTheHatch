// A short comic close-up lives on its own layer. No readback from the combat
// WebGL context, no second simulation and no rebuilding meshes on tap.
import { renderer } from "../renderer";
import { flourish } from "./flourish";
import { durations } from "./tempo";
import { entry as choreograph, tones } from "./poses";
import { closeUp } from "./close-up";
const { sin, cos, PI } = Math;
const sat = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => 1 - (1 - sat(x)) ** 3;
const TAU = 2 * PI;
const W = 440,
  H = 326;
const names = [
  ["#48227f", "#d182ff"],
  ["#b52a67", "#ffa62c"],
  ["#1478a6", "#77f0d9"],
  ["#304ba9", "#5ecde6"],
  ["#12498d", "#4fcffe"],
  ["#5329ae", "#c381ff"],
  ["#b43e5e", "#ffa96a"],
  ["#48258e", "#bea2ff"],
  ["#107655", "#c9ea49"],
  ["#7d384a", "#ffd566"],
  ["#1263b7", "#8de5ff"],
  ["#b72b33", "#ff9748"],
  ["#c43922", "#ffc944"],
  ["#087457", "#69f8ba"],
  ["#a03b71", "#ffa6b6"],
  ["#293793", "#9289ff"],
  ["#9c2870", "#e582ee"],
  ["#bc3625", "#ffb03f"],
];
const inches = [
  160, 200, 169, 174, 195, 251, 170, 190, 193, 190, 198, 194, 189, 168, 175,
  170, 176, 199,
];
function pose(n, t) {
  const snap = ease((t - 0.62) * 5),
    pull = sin(PI * sat((t - 0.08) / 0.65));
  const z = 1 + 0.14 * pull - 0.12 * snap;
  const k = sin(t * PI);
  let yaw = 0.52 - 0.91 * ease(t * 2.65),
    roll = 0,
    stretch = 1,
    bob = 0,
    zoom = 1;
  switch (n) {
    case 0:
      yaw = -0.58 + k * 0.96 + TAU * ease((t - 0.55) * 2.7);
      roll = 0.08 * sin(21 * t);
      stretch = 1 + 0.16 * pull;
      break;
    case 1:
      yaw = 0.43 * sin(10 * t);
      stretch = 1 - 0.17 * pull + 0.22 * snap;
      bob = 5 * cos(18 * t);
      break;
    case 2:
      yaw = 0.6 - 0.92 * ease(t * 2);
      roll = -0.21 + 0.26 * sin(7 * t);
      bob = 22 * pull - 24 * snap;
      break;
    case 3:
      yaw = 0.21 * sin(8 * t);
      roll = 0.1 * cos(9 * t);
      zoom = 0.85 + 0.35 * pull;
      stretch = 1.1 - 0.19 * pull;
      break;
    case 4:
      yaw = 1.08 - 0.88 * t;
      roll = 0.14 + 0.09 * sin(45 * t);
      bob = 9 * Math.abs(sin(39 * t));
      zoom = 0.87 + 0.35 * t;
      break;
    case 5:
      stretch = 1 - 0.27 * pull + 0.25 * snap;
      bob = 9 * pull - 34 * snap;
      roll = 0.16 * sin(8 * t);
      yaw = 0.63 - 0.89 * ease(t * 1.8);
      break;
    case 6:
      zoom = 0.71 + 0.19 * ease(t * 4) + 0.25 * ease((t - 0.38) * 4);
      stretch = 1 + 0.14 * sin(17 * t);
      roll = 0.08 * sin(18 * t);
      break;
    case 7:
      yaw = 0.3 * cos(t * 14);
      zoom = 0.72 + 0.27 * ease(t * 4) + 0.25 * snap;
      roll = 0.09 * sin(t * 62);
      break;
    case 8:
      yaw = -0.8 + 0.54 * ease(t * 2);
      stretch = 1.16 - 0.27 * snap;
      roll = -0.21 + 0.39 * snap;
      break;
    case 9:
      yaw = -0.38;
      stretch = 0.78 + 0.11 * sin(t * 9) + 0.28 * snap;
      roll = 0.3 - 0.56 * snap;
      bob = 12 * pull - 13 * snap;
      break;
    case 10:
      yaw = -0.77 + 0.86 * ease(t * 1.6);
      stretch = 0.85 + 0.22 * snap;
      bob = 19 * pull - 42 * snap;
      roll = -0.12 + 0.23 * snap;
      break;
    case 11:
      yaw = 0.16 * sin(7 * t);
      roll = -0.12 + 0.25 * snap;
      zoom = 0.94 + 0.12 * pull;
      stretch = 1.09 - 0.19 * pull;
      break;
    case 12:
      // Wind the bell, shuffle sideways, then strike.
      yaw = 0.25 * sin(t * 18);
      roll = 0.13 * sin(t * 38);
      bob = 5 - 11 * Math.abs(sin(t * 19));
      stretch = 1 - 0.1 * pull + 0.23 * snap;
      break;
    case 13:
      yaw = -0.55 + 0.64 * ease(t * 2.1);
      roll = 0.1 * sin(t * 12) - 0.48 * snap;
      bob = 9 * cos(t * 12) + 7 * snap;
      stretch = 1 - 0.13 * pull + 0.1 * snap;
      break;
    case 14:
      yaw = -0.34 + 0.48 * ease(t * 3);
      zoom = 0.9 + 0.14 * pull + 0.11 * snap;
      bob = 6 * sin(9 * t);
      stretch = 1 + 0.11 * pull - 0.14 * snap;
      roll = 0.14 * sin(6 * t);
      break;
    case 15:
      yaw = 0.37 * sin(9 * t);
      bob = 12 * pull - 17 * snap;
      stretch = 1 - 0.11 * pull + 0.13 * snap;
      roll = 0.15 * cos(9 * t);
      break;
    case 16:
      yaw = 0.28 * sin(t * 17) - TAU * ease((t - 0.54) * 2.6);
      stretch = 1 - 0.12 * pull + 0.22 * snap;
      roll = -0.18 * sin(8 * t);
      bob = -5 * pull - 10 * snap;
      break;
    case 17:
      yaw = 0.47 + 0.44 * pull - 0.16 * snap;
      zoom = 0.88 + 0.29 * snap;
      stretch = 1 - 0.2 * pull + 0.1 * snap;
      bob = 12 * pull - 6 * snap;
      roll = 0.1 * pull - 0.19 * snap;
      break;
  }
  return {
    yaw,
    roll,
    stretch,
    bob,
    scale: z * zoom * (0.78 + 0.22 * ease(t * 5)),
    action: 0.54 + 0.44 * pull,
  };
}
function star(ctx, x, y, r, skew) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = skew + (i * PI) / 4,
      l = i % 2 ? r * 0.27 : r;
    ctx.lineTo(x + cos(a) * l, y + sin(a) * l * 1.25);
  }
  ctx.closePath();
  ctx.fill();
}
function rays(c, card, t, rank) {
  const [dark, light] = names[card.n] || tones[card.slot];
  const g = c.createRadialGradient(220, 155, 14, 220, 155, 242);
  g.addColorStop(0, "#fff8d8");
  g.addColorStop(0.42, light);
  g.addColorStop(1, dark);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.save();
  c.translate(220, 155);
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32 + t * 0.23,
      r = 38 + 41 * sin(i * 789 + t * 11);
    c.fillStyle = i % 2 ? "#ffffff5c" : "#ffffff20";
    c.beginPath();
    c.moveTo(r * cos(a), r * sin(a));
    c.lineTo(333 * cos(a - 0.05), 333 * sin(a - 0.05));
    c.lineTo(333 * cos(a + 0.095), 333 * sin(a + 0.095));
    c.fill();
  }
  c.fillStyle = "#ffffff47";
  c.beginPath();
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 39; j++) {
        const x = s * (151 + i * 9),
          y = -168 + j * 9 + (i % 2) * 4.5;
        c.moveTo(x, y);
        c.arc(x, y, 0.28 + i * 0.27, 0, TAU);
      }
  c.fill();
  c.fillStyle = rank === 4 ? "#fff88b" : "#fffbdb";
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      d = 123 + ((i * 31) % 54) + t * 13;
    star(
      c,
      cos(a) * d,
      sin(a) * d * 0.77,
      Math.abs(sin(t * 6 + i)) * (i % 3 ? 8 : 15),
      t * 0.7,
    );
  }
  c.restore();
}
function caption(c, x, y, txt, size, bright, outline, edge = 5) {
  c.save();
  c.translate(x, y);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "1000 " + size + "px system-ui,'Microsoft YaHei',sans-serif";
  c.lineJoin = "round";
  c.lineWidth = edge;
  c.strokeStyle = outline;
  c.strokeText(txt, 0, 0);
  c.fillStyle = bright;
  c.fillText(txt, 0, 0);
  c.restore();
}
function front(c, card, t, rank, arrival) {
  const [dark] = names[card.n] || tones[card.slot];
  c.save();
  c.translate(220, 263);
  c.rotate(-0.066);
  const z = 0.8 + 0.2 * ease(t * 6) + 0.08 * sin(sat(t * 5) * PI);
  const txt = arrival ? card.name : card.move + "！";
  c.scale(z * Math.min(1, 377 / (txt.length * 43)), z);
  caption(c, 4, 6, txt, 43, dark, "#fff", 13);
  caption(c, 5, 7, txt, 43, dark, "#302039", 9);
  caption(c, 0, 0, txt, 43, rank >= 3 ? "#fff28c" : "#fff9df", "#302039", 8);
  c.restore();
  c.save();
  const who = arrival ? "神兽现身" : card.name;
  const half = who.length * 10 + 25;
  c.translate(half + 14, 58);
  c.rotate(-0.068);
  c.fillStyle = "#182443";
  c.beginPath();
  c.moveTo(-half + 5, -16);
  c.lineTo(half + 6, -16);
  c.lineTo(half - 5, 16);
  c.lineTo(-half - 6, 16);
  c.closePath();
  c.lineWidth = 2.5;
  c.strokeStyle = "#fff";
  c.stroke();
  c.fill();
  caption(c, 0, 0, who, 19, arrival ? "#ffe47f" : "white", "#182443", 1);
  c.restore();
  for (const [pos, s] of [
    [0.082, 1],
    [0.935, -1],
  ]) {
    c.save();
    c.translate(W * 0.5, H * pos);
    c.rotate(-0.062);
    c.scale(1, s);
    c.fillStyle = "#1a233e";
    c.fillRect(-260, -38, 520, 32);
    c.fillStyle = "#ffea82";
    c.fillRect(-260, -11, 520, 5);
    c.fillStyle = "#fff";
    c.fillRect(-260, -6, 520, 2);
    c.restore();
  }
}
export function makeCutIn(scene, sound, reduced) {
  const shell = document.createElement("div");
  shell.className = "burst-panel";
  shell.hidden = true;
  shell.innerHTML =
    "<div><canvas></canvas><canvas></canvas><canvas></canvas></div>";
  const [paper, model, ink] = shell.querySelectorAll("canvas");
  for (const el of [paper, model, ink]) {
    el.width = W * 2;
    el.height = H * 2;
  }
  const back = paper.getContext("2d"),
    frontInk = ink.getContext("2d");
  scene.append(shell);
  let actor,
    team = [],
    stars = {},
    card,
    rank,
    arrival = false,
    played = false,
    failed = false;
  function warm() {
    if (failed) return;
    try {
      actor ??= renderer(model);
      actor.prepare(
        team.map((p) => p.form),
        stars,
        true,
      );
    } catch (err) {
      // Reduced-resource devices keep the main arena and QTE.
      failed = true;
      actor = null;
      console.warn("特写不可用，保留场内演出", err);
    }
  }
  function lost(e) {
    e.preventDefault();
    actor = null;
    shell.hidden = true;
  }
  function restored() {
    failed = false;
    warm();
  }
  model.addEventListener("webglcontextlost", lost);
  model.addEventListener("webglcontextrestored", restored);
  function draw(t) {
    if (!actor || !card) return;
    if (reduced) {
      if (played) return;
      t = 0.54;
    }
    const entry = ease(t / 0.16),
      exit = ease((t - 0.875) / 0.14);
    shell.style.opacity = String(Math.min(1, t * 14, (1 - t) * 10));
    shell.firstChild.style.transform =
      "translateX(" + (-60 * (1 - entry) + exit * 59) + "%)";
    const n = card.n,
      body = n < 18 ? pose(n, t) : choreograph(card.slot, t),
      m = actor.cache[card.form];
    for (const [layer, c] of [
      ["behind", back],
      ["front", frontInk],
    ]) {
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.clearRect(0, 0, W, H);
      if (layer === "behind" && card.slot < 77) rays(c, card, t, rank);
      c.save();
      c.translate(W / 2, 154 + body.bob * 0.44);
      if (n < 18) flourish(c, n, t, layer);
      else closeUp(c, card.slot, t, layer === "front");
      c.restore();
      if (layer === "front") front(c, card, t, rank, arrival);
    }
    actor.begin(0.17, 0, 0, (H * 800) / W);
    // A projecting crown or long ears should clear both slanted panel edges.
    const target = (inches[n] || tones[card.slot][2]) * body.scale;
    const tall = target * ((2 * m.center) / m.span) * body.stretch;
    const fit = Math.min(1, (244 + 1.45 * Math.min(0, body.bob)) / tall);
    const scale = (target * fit * 800) / W / m.span;
    actor.draw(
      card.form,
      0,
      ((H / 2 - 154 - body.bob) * 800) / W,
      0,
      scale,
      body.yaw,
      body.stretch,
      body.roll,
      m.center * body.stretch,
      t * 1.05,
      body.action,
      0,
      t > 0.84 ? (t - 0.84) * 2 : 0,
      0.027,
      [1, 0.78, 0.14],
      0.1,
    );
    if (!played && t > 0.44) {
      played = true;
      sound("cast:" + card.id);
    }
  }
  return {
    prepare(next, ranks = {}) {
      team = next;
      stars = ranks;
      warm();
    },
    start(p, grade) {
      if (!actor || !actor.cache[p.form]) return 0;
      card = p.card;
      arrival = !!p.boss;
      rank = grade;
      played = false;
      shell.hidden = false;
      shell.dataset.animal = card.id;
      draw(0.001);
      return reduced ? 0.44 : durations[grade];
    },
    draw,
    hide() {
      card = null;
      shell.hidden = true;
    },
    dispose() {
      model.removeEventListener("webglcontextlost", lost);
      model.removeEventListener("webglcontextrestored", restored);
      actor?.dispose();
      actor = null;
      shell.remove();
    },
  };
}
