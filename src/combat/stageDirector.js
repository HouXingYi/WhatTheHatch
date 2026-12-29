import { createShow } from "./show/effects";
import { P, Y0 } from "./renderer";
import { limit, limit as clip } from "./field/ring";
const { sin: sn, cos: co, PI } = Math,
  TAU = 2 * PI;
const sand = {
  island: [0.99, 0.82, 0.49],
  caldera: [0.98, 0.57, 0.37],
  tide: [0.37, 0.82, 0.85],
  midnight: [0.61, 0.55, 0.86],
  eclipse: [0.47, 0.42, 0.69],
};
// V19 canvas direction. The camera never changes the arena simulation.
export function createDirector({
  root,
  renderer: R3,
  sound,
  pic,
  catalog,
  textAt,
  options,
}) {
  const $ = (id) => root.getElementById(id),
    field = $("field"),
    overlay = $("fx"),
    ctx = overlay.getContext("2d");
  let framing = 1,
    sceneDim = 0,
    shake = 0,
    fx = [],
    focusX = 0,
    focusY = 0,
    camZoom = 1;
  const hitStop = { remaining: 0 };
  const poses = new WeakMap();
  function display(unit) {
    if (!poses.has(unit)) poses.set(unit, {});
    return poses.get(unit);
  }
  function advance(dt) {
    fx.forEach((f) => (f.age += dt));
    fx = fx.filter((f) => f.age < f.d);
  }
  function reset() {
    $("cyanCast").hidden = $("redCast").hidden = true;
    hitStop.remaining = 0;
    framing = camZoom = 1;
    focusX = focusY = shake = hitStop.remaining = 0;
    fx = [];
  }
  function visual(type, p, d = {}) {
    if (type === "cast") d = { targets: [], center: p, ...d };
    if (type === "hit" && d.skill && d.big) {
      hitStop.remaining = 0.062;
      shake = 0.186;
      fx.push({
        type: "impact",
        p,
        at: { x: p.x, y: p.y },
        age: 0,
        d: 0.44,
        angle: Math.atan2(d.y * sn(P), d.x),
        color: d.src.card?.color || d.src.s.color,
        id: d.src.id,
      });
    }
    let dur = d.d || { hit: 0.39, out: 0.82, wave: 0.54, cast: 1.16 }[type];
    if (type === "hit" && d.direct) dur = 0.074;
    if (type === "hit") {
      sound((d.big ? "boom:" : "hit:") + catalog[p.form][5]);
      if (d.big && !d.skill) {
        hitStop.remaining = 0.027;
        shake = 0.06;
      }
    }
    if (type === "cast") {
      sound(catalog[p.form][5]);
      fx = fx.filter((f) => f.type !== "cast" || f.p.side !== p.side);
    }
    if (type === "out") {
      sound("ko:" + catalog[p.form][5]);
      shake = 0.155;
    }
    if (!dur) return;
    fx.push({
      p,
      type,
      x: p.x,
      y: p.y,
      age: 0,
      ...d,
      d: dur,
      dir: type === "hit" ? [d.x, d.y] : null,
      at: { x: p.x, y: p.y },
    });
  }
  function ellipse(x, y, w, h, c, stroke, l = 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(w), Math.abs(h), 0, 0, TAU);
    fill(c, stroke, l);
  }
  function fill(c, s, l) {
    if (c) {
      ctx.fillStyle = c;
      ctx.fill();
    }
    if (s) {
      ctx.strokeStyle = s;
      ctx.lineWidth = l;
      ctx.stroke();
    }
  }
  function path(list, c, s, l) {
    ctx.beginPath();
    for (let i = 0; i < list.length; i += 2) ctx.lineTo(list[i], list[i + 1]);
    if (c) ctx.closePath();
    fill(c, s, l);
  }
  function star(x, y, r, c) {
    let a = [];
    for (let i = 0; i < 8; i++) {
      let d = (i * PI) / 4,
        l = r * (i % 2 ? 0.31 : 1);
      a.push(x + co(d) * l, y + sn(d) * l);
    }
    path(a, c);
  }
  function label(x, y, msg, s, c = "#fff", o = "#2a2156", l = 6) {
    ctx.font = "1000 " + s + 'px "Microsoft YaHei",system-ui';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeStyle = o;
    ctx.lineWidth = l;
    ctx.strokeText(msg, x, y);
    ctx.fillStyle = c;
    ctx.fillText(msg, x, y);
  }
  const X = (p) => 400 + p.x,
    Y = (p, h = 0) => Y0 + p.y * sn(P) - h * co(P);
  const show = createShow({
    R3,
    c: ctx,
    X,
    Y,
    display,
    label,
    ellipse,
    star,
    path,
    P,
    options,
  });
  function drawWorld(w, time, dt, phase, qte) {
    const { draw } = R3;
    const amplitude = options.reduced ? 0 : shake;
    let sx = amplitude * co(103 * time) * 34,
      sy = amplitude * sn(132 * time) * 39;
    shake = Math.max(0, shake - dt);

    let extent = 0;
    for (const p of w.pets)
      if (!p.dead) {
        const head = p.z + 111 * p.scale + (p.ult?.n === 2 ? 76 : 0);
        extent = Math.max(
          extent,
          350 - Y(p, head),
          Math.abs(p.x) + p.rad * 0.92,
        );
      }
    // Preserve a margin over the rear rim for the apex of a jump.
    const fit = limit((qte ? 324 : 346) / Math.max(1, extent), 0.72, 1);
    framing = Math.min(fit, framing + dt * 0.72);
    R3.setRingDepth(w.aspect, framing);
    R3.begin(P, 350 - Y0 - sy, sx, 800);
    const scene = focusShot(w, dt, phase, qte),
      preview = qte && options.focus,
      dim = preview ? 0.48 : scene.dim;
    sceneDim = dim;
    draw(
      "stage",
      0,
      0,
      0,
      w.r,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      sand[
        w.boss
          ? w.pets[3].card.id
          : phase === "trial"
            ? w.pets[0].card.id
            : "island"
      ] ?? sand.island,
      -dim * 0.82,
    );
    draw("stripe", 0, 0.1, 0, w.r, w.t > 16 ? (w.t - 16) * 0.33 : 0);
    let c = ctx;
    c.setTransform(overlay.width / 800, 0, 0, overlay.height / 800, 0, 0);
    c.clearRect(0, 0, 800, 800);
    c.save();
    c.translate(400, 400);
    c.scale(framing, framing);
    c.translate(sx - 400, sy - 350);
    c.lineCap = c.lineJoin = "round";
    show.draw(w, time, dt, preview ? qte : null, scene, dim);
    for (let f of fx) if (f.type !== "cast") drawEffect(f);
    show.damage(fx, qte);
    if (qte) {
      const { p, kind, match, scale, age } = qte;
      const on = match ? "#49ffd1" : "#ffd53e";
      if (!p.dead) {
        const u = X(p),
          v = display(p).drawY || Y(p, 47);
        if (kind === "ring") {
          const rad = 63,
            ry = rad;
          ellipse(u, v, rad, ry, "#41217c33", "#44365f", 11);
          ellipse(u, v, rad, ry, null, "#fff", 6);
          ellipse(u, v, rad * scale, ry * scale, null, "#713620", 13);
          ellipse(u, v, rad * scale, ry * scale, null, on, 8);
        } else if (kind === "quick") {
          const color = match ? "#31ff99" : "#ff6b75";

          c.save();
          c.translate(u, v);
          c.rotate(match ? 0 : age * 2);
          for (let k = 0; k < 4; k++) {
            c.rotate(PI / 2);
            path([23, 60, 60, 60, 60, 23], null, "#3e2557", 14);
            path([23, 60, 60, 60, 60, 23], null, color, 9);
          }
          c.restore();
        }
      }
    }
    battleHud(w, scene);
    c.restore();
  }
  function drawEffect(f) {
    const { p, type, at } = f,
      q = limit(f.age / f.d, 0, 1),
      s = 1 - q,
      x = X(at),
      y = Y(at, 57),
      c = ctx;
    c.save();
    c.globalAlpha = Math.min(1, s * 4);
    if (type === "impact") impact(f, q);
    else if (type === "out" || type === "hit") {
      let big = type === "out";
      if (!big) c.globalAlpha *= 0.61;
      if (sceneDim && !f.skill && type === "hit") c.globalAlpha *= 0.18;
      for (let j = 0; j < 10; j++) {
        let a = (j * TAU) / 10,
          r = (big ? 95 : 45) * Math.sqrt(q),
          u = x + co(a) * r,
          v = y + sn(a) * r;
        if (j % 2) star(u, v, (big ? 25 : 13) * s, "#fff");
        else
          path(
            [
              u,
              v,
              u + co(a + 0.31) * 32 * s,
              v + sn(a + 0.31) * 32 * s,
              u + co(a) * 60 * s,
              v + sn(a) * 60 * s,
            ],
            "#ffef67",
            "#ff9241",
            2,
          );
      }
      if (type === "out")
        label(
          clip(x, 82, 718),
          y - 50 * q,
          p.reason === "hp" ? "体力耗尽" : "出界！",
          42,
          p.reason === "hp" ? "#ffa99e" : "#ffeb70",
        );
    } else if (type === "heal") {
      label(
        clip(x, 48, 750),
        y - 48 - 55 * q,
        "+" + f.n,
        32,
        "#b2ffae",
        "#146859",
        7,
      );
    }
    c.restore();
  }
  function currentShot() {
    let f = null;
    for (const v of fx)
      if (v.type === "cast" && (!f || !v.p.side || f.p.side)) f = v;
    return f;
  }
  function rate() {
    const f = currentShot();
    if (!options.slow) return 1;
    if (f) {
      const a = f.age;
      if (a < 0.19) return 0.52;
    }

    return 1;
  }
  function focusShot(w, dt, phase, qte) {
    const f = currentShot(),
      q = f ? limit(f.age / f.d, 0, 1) : 0;
    let k = f ? Math.min(1, q * 8, (1 - q) * 3.7) : 0;
    const factor = options.zoom ? (qte ? 0.92 : k) : 0;
    let x = 0,
      y = 0;
    if (f) {
      const t = f.targets.length === 1 ? f.targets[0] : f.center;
      x = (f.p.x + t.x) * 0.5;
      y = (Y(f.p, 56) + Y(t, 56)) * 0.5 - 350;
    }
    if (qte) {
      x = qte.p.x;
      y = Y(qte.p, 60) - 327;
    }
    const r = Math.min(1, dt * 17);
    if (phase === "trial") {
      // Frame the whole interaction, including the animal being thrown.
      let reach = 1;
      for (const p of w.pets) {
        if (p.dead) continue;
        reach = Math.max(
          reach,
          Math.abs(p.x) + 88,
          Math.abs(Y(p, p.z + 52) - 350) + 96,
        );
      }
      const target = limit(309 / reach, 1, 1.43);
      camZoom =
        dt === 0
          ? target
          : camZoom +
            (target - camZoom) * Math.min(1, dt * (target < camZoom ? 23 : 4));
      x = y = 0;
    } else camZoom += (1 + 0.105 * factor - camZoom) * r;
    focusX += (x * factor - focusX) * r;
    focusY += (y * factor - focusY) * r;
    const zoom = phase === "lobby" || !options.zoom ? 1 : camZoom;
    const style =
      "translate(" +
      (-focusX * (zoom - 1)) / 8 +
      "%," +
      (-focusY * (zoom - 1)) / 8 +
      "%) scale(" +
      zoom +
      ")";
    field.style.transform = overlay.style.transform = style;
    const dim = k * (options.focus ? 0.23 : 0);
    root.querySelector(".sky").style.filter = dim
      ? "brightness(" + (1 - 0.45 * dim) + ")"
      : "";
    return { f, dim, q };
  }
  function impact(f, q) {
    const c = ctx,
      s = 1 - q,
      u = X(f.at),
      v = Y(f.at, 53);
    c.save();
    c.translate(u, v);
    c.rotate(f.angle);
    c.globalAlpha = 0.52 * s;
    const halo = c.createRadialGradient(0, 0, 0, 0, 0, 134);
    halo.addColorStop(0, "#fff");
    halo.addColorStop(0.32, f.color + "a2");
    halo.addColorStop(1, f.color + "00");
    ellipse(0, 0, 134, 134, halo);
    for (let i = 0; i < 13; i++) {
      const a = (i * TAU) / 13,
        r = (46 + (i % 4) * 21) * Math.sqrt(q);
      c.save();
      c.rotate(a);
      path([r, -6 * s, r + 74 * s, 0, r, 6 * s], i % 2 ? "white" : "#fff076");
      if (i % 3 === 0) star(r + 31, 0, 17 * s, "white");
      c.restore();
    }
    c.lineWidth = 6 * s;
    c.strokeStyle = "#fffcce";
    for (let i = 0; i < 2; i++)
      ellipse(
        28 + q * 80 - i * 30,
        0,
        22 * s,
        (34 + i * 28) * s,
        null,
        i ? "#fff" : f.color,
        7 * s,
      );
    c.restore();
  }
  function battleHud(w) {
    const a = w.pets.find((p) => p.side && p.winding && !p.dead);
    for (let side of [0, 1]) {
      const f = fx
        .slice()
        .reverse()
        .find((e) => e.type === "cast" && e.p.side === side);
      const root = $(side ? "redCast" : "cyanCast");
      const caster = f ? f.p : side ? a : null;
      root.hidden = !caster;
      if (caster) {
        if (root.dataset.id !== String(caster.form)) {
          root.dataset.id = caster.form;
          root.innerHTML =
            pic(caster.form) + "<div><small></small><b></b></div>";
        }
        const name = catalog[caster.form];
        textAt(root.querySelector("small"), f ? name[0] : "蓄力中");
        let value = name[2];

        textAt(root.querySelector("b"), value);
      }
    }
  }

  return {
    drawWorld,
    reset,
    visual,
    rate,
    advance,
    hitStop,
  };
}
