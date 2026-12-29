import { P, Y0 } from "./renderer";
import {
  limit as clip,
  limit,
  norm,
  origin,
  BATTLE,
  dir,
  distance,
  plan,
} from "./engine";
import { species } from "./profiles";
const { sin: sn, cos: co, PI } = Math,
  TAU = 2 * PI;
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
  let sceneDim = 0,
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
    camZoom = 1;
    focusX = focusY = shake = hitStop.remaining = 0;
    fx = [];
  }
  function visual(type, p, d) {
    if (type === "cast" && p.id === 18) sound("boom");
    if (type === "echo" && d.echo) sound("midnight");
    if (type === "warning") sound("alarm");
    if (type === "break") sound("break");
    if (type === "parry") sound("parry");
    if (type === "hit" && d.skill && !d.protected) {
      hitStop.remaining = 0.062;
      shake = 0.186;
      fx.push({
        type: "impact",
        p,
        at: { x: p.x, y: p.y },
        age: 0,
        d: 0.44,
        angle: Math.atan2(d.y * sn(P), d.x),
        color: d.src.s.color,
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
  function drawWorld(w, time, dt, phase, qte) {
    const { draw } = R3;
    const amplitude = options.reduced ? 0 : shake;
    let sx = amplitude * co(103 * time) * 34,
      sy = amplitude * sn(132 * time) * 39;
    shake = Math.max(0, shake - dt);
    R3.begin(P, 350 - Y0 - sy, sx);
    const scene = focusShot(w, dt, phase),
      preview = qte && options.focus,
      dim = preview ? 0.72 : scene.dim;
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
      [1, 1, 1],
      -dim * 0.82,
    );
    draw(
      "stripe",
      0,
      0.1,
      0,
      w.r,
      w.t > BATTLE.shrinkAt ? (w.t - BATTLE.shrinkAt) * 0.33 : 0,
    );
    let c = ctx;
    c.setTransform(overlay.width / 800, 0, 0, overlay.height / 700, 0, 0);
    c.clearRect(0, 0, 800, 700);
    c.save();
    c.translate(sx, sy);
    c.lineCap = c.lineJoin = "round";
    for (let f of fx) {
      let q = f.age / f.d,
        p = f.p,
        u = f.end;
      switch (f.type) {
        case "ice":
          draw("ice", p.x, 1, p.y, 180 * Math.min(1, q * 14, (1 - q) * 6));
          for (let i = 0; i < 9; i++) {
            let a = (i * TAU) / 9;
            draw(
              "shard",
              p.x + 150 * co(a),
              0,
              p.y + 150 * sn(a),
              Math.max(0, 1 - 2.6 * q) * 38,
              a,
              1,
              co(a) * 0.32,
            );
          }
          break;
        case "swirl":
          draw("whirl", p.x, 0, p.y, 207, 10 * q);
          break;
        case "scoop":
          draw(
            "ball",
            p.x * (1 - q) + u.x * q,
            65 * (1 - q) + 195 * sn(PI * q),
            p.y * (1 - q) + u.y * q,
            24,
            0,
            1,
            0,
            0,
            0,
            0,
            0,
            0,
            0.04,
            [0.83, 0.4, 0.98],
          );
          break;
        case "mark":
          ellipse(X(p), Y(p), f.r, f.r * sn(P), f.color + "20", f.color, 4);
          ellipse(X(p), Y(p), f.r * q, f.r * sn(P) * q, null, "#ffffffbd", 4);
          break;
      }
    }
    for (const p of w.pets) {
      const isCaster = preview ? qte.p === p : scene.f && scene.f.p === p,
        locked = preview
          ? qte.targets.includes(p)
          : scene.f && scene.f.targets.includes(p);
      const strength = isCaster || locked ? dim : -dim * 0.86;
      let b = w.t - p.time;
      if (p.dead && b > 0.85) continue;
      let hop = p.air ? sn((PI * p.air) / p.hang) : 0;
      let move = norm(p.dx, p.dy) / 134,
        age = p.miss ? 10 : w.t - p.castAt;
      let jump = p.dead ? 0 : hop * (p.jump ? 179 : 115);
      let x = p.x,
        z = p.y,
        h = jump + Math.abs(sn(time * 7.5)) * move * 8;
      let lean =
        limit(-p.dx * 0.001, -0.14, 0.14) + sn(time * 4 + p.phase) * 0.025;
      if (p.control && !p.dead) {
        const m = p.control,
          d = w.tick - m.last,
          t = (w.tick - m.start) / 12;
        if (p.id === 4) {
          h = 128 * Math.sin((Math.min(1, t) * PI) / 2) + sn(time * 7) * 4;
          lean = 0.12 * sn(t * 3);
        }
        if (p.id === 6 && m.targets[0]) {
          const v = dir(p, m.targets[0]),
            k = 52 * Math.max(0, 1 - d / 3);
          x += v[0] * k;
          z += v[1] * k;
          lean -= k * 0.008;
        }
        if (p.id === 0) lean += sn(t * 28) * 0.15;
      }
      let scale = p.boss
        ? w.t
          ? 202
          : 219
        : (w.t ? 110 : 139) * (p.s.mass * 0.116 + 0.89);
      if (p.id === 12 && p.guard && p.savior === p)
        scale *= 1 + 0.28 * Math.min(1, p.guard * 5);
      let action = Math.max(
        0,
        sn(Math.min(1, p.swing / 0.27) * PI),
        p.action > 0 ? sn((PI * p.action) / 0.7) : 0,
      );
      if (p.id === 3 && age > 0.55 && age < 0.99)
        action = sn((PI * (age - 0.55)) / 0.44);
      if (p.id === 4 && age > 0.73 && age < 1.24)
        action = sn((PI * (age - 0.73)) / 0.51);
      if (p.id === 1 && age < 0.87) h += 36 * sn((PI * age) / 0.87);
      if (p.id === 2 || p.id === 1) h += 6 + sn(3 * time + p.phase) * 5;
      if (p.dead) {
        if (p.reason === "hp") {
          h = Math.max(0, 54 - 95 * b);
          scale *= Math.max(0.001, 1 - 1.7 * b);
          lean += Math.min(1.47, b * 6);
        } else {
          x *= 1 + b * 0.71;
          z *= 1 + b * 0.71;
          h = 74 + 240 * b - 754 * b * b;
          scale *= 1 - b;
          lean += b * 7;
        }
      } else {
        draw("shadow", x + 4, 2, z + 6, 54);
        draw(
          "pad" + p.side,
          x,
          3,
          z,
          55,
          0,
          1,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          [1, 1, 1],
          Math.min(strength, 0) * 0.78,
        );
      }
      if (p.target && action) {
        const vec = dir(p, p.target);
        x += action * vec[0] * 14;
        z += action * vec[1] * 14;
      }
      if (
        p.id === 6 &&
        age < (p.directFlash ? 0.265 : 0.795) &&
        p.targets?.[0]
      ) {
        let v = dir(p, p.targets[0]),
          k = sn(((age % 0.265) / 0.265) * PI) * 56;
        x += v[0] * k;
        z += v[1] * k;
      }
      let yaw = p.target
        ? limit((p.target.x - p.x) / 97, -1, 1) * 1.12
        : -p.x * 0.0026;
      if (p.boss && !p.target) yaw = [-0.59, 0.43, -0.11, -0.51][p.id - 18];
      const pose = display(p);
      pose.yaw =
        pose.yaw == null
          ? yaw
          : pose.yaw + limit(dt * 14, 0, 1) * (yaw - pose.yaw);
      let m = R3.cache[p.form],
        size = scale / m.span;
      let stretch =
        1 + sn(time * 3.7 + p.phase) * 0.023 - action * 0.119 + p.flash * 0.89;
      if (p.stun > 0.4) lean += 0.154 * sn(23 * time);
      draw(
        p.form,
        x,
        h + 4,
        z,
        size,
        pose.yaw,
        stretch,
        lean,
        0,
        time,
        action,
        move,
        p.flash * 3.9,
        0.025 + Math.max(0, strength) * 0.035,
        isCaster ? [1, 0.91, 0.25] : p.side ? [1, 0.32, 0.25] : [0.32, 1, 0.92],
        strength,
      );
      pose.drawY = Y(p, h + scale * 0.52);
      if (p.id >= 18) {
        for (let j = 0; j < 6; j++)
          star(
            X(p) + sn(time * 4 + j * 5) * scale * 0.38,
            Y(p, scale * (0.8 + ((time * 0.72 + j / 6) % 1) * 0.49)),
            ((j % 3) + 2) * 1.6,
            j % 2 ? p.s.color : "#ffdf45",
          );
      }
      if (strength > 0) reticle(p, isCaster, strength, time);
      if (p.guard && !(p.id === 12 && p.savior === p))
        draw("parasol", x, scale + 11 + h, z, 66, 0.35 * time);
      if (p.dead) continue;
      let speed = norm(p.vx, p.vy);
      if (speed > 198) {
        for (let j = -1; j < 2; j++) {
          let u = x + 400 + ((j * p.vy) / speed) * 22,
            v = Y(p, 56) - ((j * p.vx) / speed) * 23;
          path(
            [u, v, u - p.vx * 0.19, v - p.vy * 0.12],
            null,
            "#ffffffe0",
            j ? 3 : 7,
          );
        }
      }
      if (p.stun > 0.49)
        for (let j = 0; j < 3; j++)
          star(
            X(p) + 32 * sn(time * 6 + j * 2.09),
            Y(p, h + scale + 10) + 6 * co(time * 6 + j * 2.09),
            10,
            "#ffe33b",
          );
      if (!w.t && p.i !== 1)
        path(
          [X(p) - 14, Y(p) + 35, X(p) + 14, Y(p) + 35, X(p), Y(p) + 51],
          p.side ? "#f45352" : "#059694",
          "white",
          3,
        );
      else if (w.t) {
        c.globalAlpha = 1 + Math.min(0, strength) * 0.83;
        // Leave the bar below the feet unless it would cover a nearer face.
        const margin = pose.raised ? 10 : 0;
        pose.raised = w.pets.some(
          (v) =>
            v !== p &&
            !v.dead &&
            Math.abs(v.x - p.x) < 73 + margin &&
            v.y > p.y + 18 &&
            v.y - p.y < (v.boss ? 286 : 204) + margin,
        );
        const hx = X(p) - 43,
          hy = pose.raised ? Math.max(Y(p) - scale - 13, 90) : Y(p) + 24;
        c.save();
        c.translate(hx, hy);
        c.fillStyle = "#fff";
        c.fillRect(-5, -5, 96, 22);
        c.fillStyle = "#29213f";
        c.fillRect(-3, -3, 92, 18);
        c.fillStyle = p.side ? "#ff465b" : "#11dfb1";
        c.fillRect(0, 0, (86 * p.hp) / p.s.hp, 12);
        c.fillStyle = "#28214e88";
        for (let i = 1; i < 4; i++) c.fillRect(21.5 * i, 0, 2, 12);
        c.restore();
        if (distance(origin, p) > w.r - 38)
          ellipse(X(p), Y(p), 52, 35, null, "#ff4c51", 4 + sn(time * 24) * 2);
        c.globalAlpha = 1;
      }
    }
    for (let f of fx) if (f.type !== "cast") drawEffect(f);
    if (qte) {
      const { p, targets, kind, match, scale, age } = qte,
        first = targets[0],
        drawY = display(p).drawY;
      const on = match ? "#49ffd1" : "#ffd53e";
      const target =
        p.id === 4
          ? p.control.center
          : [2, 9, 10, 12].includes(p.id)
            ? p
            : first;
      if (target && !target.dead) {
        const u = X(target),
          v = p.id === 4 ? Y(target) : display(target).drawY;
        if (kind === "ring") {
          if (p.id === 8) {
            const t = Math.min(1, age / qte.green);
            const to = [
              X(p),
              drawY,
              X(p) + (u - X(p)) * t,
              drawY + (v - drawY) * t,
            ];
            path(to, null, "#673622", 17);
            path(to, null, "#ffdd56", 11);
          }
          const rad = p.id === 4 ? 104 : 64,
            ry = p.id === 4 ? rad * 0.62 : rad;
          ellipse(u, v, rad, ry, "#41217c33", "#44365f", 11);
          ellipse(u, v, rad, ry, null, "#fff", 6);
          ellipse(u, v, rad * scale, ry * scale, null, "#713620", 13);
          ellipse(u, v, rad * scale, ry * scale, null, on, 8);
        } else if (kind === "quick") {
          const color = match ? "#31ff99" : "#ff6b75";
          if (p.id === 1) path([X(p), drawY, u, v], null, color, 5);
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
    } else if (scene.f) cinematic(scene);
    battleHud(w, scene);
    c.restore();
  }
  function drawEffect(f) {
    const { p, type, at, end } = f,
      q = limit(f.age / f.d, 0, 1),
      s = 1 - q,
      x = X(at),
      y = Y(at, 57),
      c = ctx;
    c.save();
    c.globalAlpha = Math.min(1, s * 4);
    if (type === "warning" && p.charge === f.info && p.boss)
      forecast(p, f.info, q);
    else if (type === "link") {
      const u = X(end),
        v = Y(end, 57);
      path([x, y, u, v], null, f.color + "80", 5);
      star(x * s + u * q, y * s + v * q - 23 * sn(PI * q), 17, "#fff78a");
    } else if (type === "ripple") {
      const r = f.radius * (0.65 + 0.35 * q);
      ellipse(x, y + 36, r, r * sn(P), null, "#7df4ff", 6 * s);
      for (let i = 0; i < 6; i++) {
        const a = (TAU * i) / 6 + q;
        star(x + co(a) * r, y + 36 + sn(a) * r * sn(P), 8 * s, "#fff");
      }
    } else if (type === "wake") {
      for (let i = 0; i < 6; i++)
        ellipse(
          x + 42 * sn(i * 9),
          y + 60 - 56 * sn(PI * q) - i * 3,
          9 * s,
          16 * s,
          i % 2 ? "#58daff" : "#fff",
          "#1276c2",
          2,
        );
    } else if (type === "cushion") {
      const ring = [];
      for (let i = 0; i < 44; i++) {
        const a = (i * TAU) / 44 + q,
          r = i % 2 ? 88 : 66;
        ring.push(x + co(a) * r, y + sn(a) * r);
      }
      path(ring, "#ffe00024", "#fff9a7", 6);
      path(ring, null, "#ff9700", 3);
    } else if (type === "echo") {
      const [from, to] = f.line;
      const x1 = X(from),
        x2 = X(to),
        y1 = Y(from),
        y2 = Y(to);
      const color = f.echo ? "#ffe259" : "#af84f8";
      path([x1, y1, x2, y2], null, color + "7a", 91 * s);
      path([x1, y1, x2, y2], null, color, 12 * s);
      for (let i = 0; i < 17; i++) {
        const k = clip(q * 1.57 - i * 0.04, 0, 1);
        star(
          x1 + (x2 - x1) * k,
          y1 + (y2 - y1) * k - 39 * sn(PI * k),
          21 * s,
          color,
        );
      }
    } else if (type === "undertow") {
      const radius = 45 + 225 * s;
      ellipse(x, y + 36, radius, radius * sn(P), "#41c4eb30", f.color, 9);
      flowArrows(x, y + 36, radius, -1);
      for (let i = 0; i < 21; i++) {
        const a = (i * TAU) / 21 + q;
        ellipse(
          x + co(a) * radius,
          y + 36 + sn(a) * radius * sn(P),
          5,
          8,
          "#d1ffff",
          "#54bdf5",
          2,
        );
      }
    } else if (type === "corona") {
      const radius = 32 + q * 355;
      ellipse(x, y + 37, radius, radius * sn(P), null, "#fcc134", 23 * s);
      ellipse(x, y + 37, radius, radius * sn(P), null, "#fffad7", 8 * s);
      for (let i = 0; i < 33; i++) {
        const a = (TAU * i) / 33;
        star(
          x + co(a) * radius,
          y + 37 + sn(a) * radius * sn(P),
          s * (i % 3 ? 16 : 32),
          "#fff88c",
        );
      }
    } else if (type === "surge") {
      if (f.boost > 0)
        label(
          clip(x, 75, 725),
          y - 43 - 46 * q,
          "能量 +" + f.boost,
          25,
          "#ffed6f",
        );
      for (let j = 0; j < 4; j++) {
        const u = x + 38 * (j - 1.5),
          v = y + 30 - 90 * q;
        path([u - 10, v + 12, u, v, u + 10, v + 12], null, "#faf69a", 9 * s);
        path([u - 10, v + 12, u, v, u + 10, v + 12], null, f.color, 4 * s);
      }
    } else if (type === "impact") impact(f, q);
    else if (type === "parry") {
      parry(p, q);
    } else if (type === "break") {
      const u = clip(X(p) + (p.x > 0 ? -94 : 94), 112, 688),
        v = clip(Y(p, 107) - q * 25, 180, 490);
      label(u, v, "打断！", 37, "#ffe041");
    } else if (type === "ice") {
      for (let i = 0; i < 12; i++) {
        let a = (i * TAU) / 12 + 0.45 * q,
          r = 128 + 28 * sn(4 * i);
        star(
          x + r * co(a),
          y + 33 + 0.68 * r * sn(a),
          7 + 5 * sn(q * 17 + i),
          "white",
        );
      }
    } else if (type === "swirl") {
      for (let i = 0; i < 14; i++) {
        let a = (i * TAU) / 14 + 8 * q,
          r = 225 * (1 - q) + 31;
        ellipse(
          x + r * co(a),
          y + 30 + sn(a) * r * 0.7,
          5 + (i % 5),
          5 + (i % 5),
          "#51d8ffbc",
          "white",
          2,
        );
      }
    } else if (type === "eruption") {
      let r = Math.sqrt(q) * 112;
      ellipse(x, y + 34, r, r * 0.62, "#ff561055", "#ff9325", 9 * s);
      for (let j = 0; j < 15; j++) {
        let a = j * 2.4,
          h = (86 + 60 * sn(j * 1.36)) * sn(PI * q),
          u = x + r * sn(a),
          v = y + 28 + r * 0.5 * co(a);
        path(
          [u - 16 * s, v, u, v - h, u + 17 * s, v],
          j % 3 ? "#ff532c" : "#ffdf49",
          "#a52a17",
          2,
        );
        star(u, v - h, 13 * s, "#fff466");
      }
    } else if (type === "wave") {
      let r = f.r * Math.sqrt(q);
      ellipse(x, y + 40, r, r * 0.65, f.color + "29", f.color, 12 * s);
      ellipse(x, y + 40, r * 0.91, r * 0.6, null, "#fff", 6 * s);
      if (f.src?.id === 19) flowArrows(x, y + 36, r, 1);
      for (let j = 0; j < 12; j++) {
        let a = (j * TAU) / 12,
          dx = x + co(a) * r,
          dy = y + 40 + sn(a) * r * 0.65 - sn(PI * q) * (32 + (j % 3) * 24);
        if (f.src && j % 3 === 0) signature(f.src, dx, dy, s);
        else ellipse(dx, dy, 9 * s, 14 * s, f.color, "white", 2);
      }
    } else if (type === "cast") {
      let u = p.side ? 645 : 155,
        v = 136 - 15 * q;
      path(
        [u - 130, v + 21, u - 111, v - 23, u + 127, v - 23, u + 112, v + 21],
        p.side ? "#df425e" : "#087e91",
        "#fff",
        4,
      );
      label(u, v, catalog[p.form][2], 25, "#fff", "#302752", 3);
    } else if (type === "out" || type === "hit") {
      let big = f.big || type === "out";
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
          p.reason === "hp" ? "击倒！" : "出界！",
          42,
          p.reason === "hp" ? "#ffa99e" : "#ffeb70",
        );
      else if ((f.skill || f.direct) && f.src.id === 6 && !p.dead)
        label(
          clip(x + 47, 48, 750),
          y - 44 - 67 * q,
          "−" + f.n,
          34,
          "#fff5af",
          "#b1254a",
          7,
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
    } else if (type === "tractor") {
      let u = X(end),
        v = Y(end);
      const ray = c.createLinearGradient(u, v - 206, u, v);
      ray.addColorStop(0, "#fff");
      ray.addColorStop(0.7, "#7cfff535");
      ray.addColorStop(1, "#4ffbff77");
      path([u - 22, v - 206, u - 76, v, u + 76, v, u + 22, v - 206], ray);
      for (let i = 0; i < 12; i++)
        star(u + sn(i * 10) * 58, v - 202 * ((q + i * 0.123) % 1), 7, "white");
      path(
        [u - 22, v - 206, u - 64, v, u + 64, v, u + 22, v - 206],
        "#fff59b17",
        "#fffdb2",
        3,
      );
      ellipse(u, v - 206, 31, 11, "#fff7a7", "#a465e5", 6);
      for (let i = 0; i < 3; i++) {
        let k = (q * 2 + i / 3) % 1;
        ellipse(u, v - k * 202, 65 - 42 * k, 14, null, "#fff", 3);
      }
    } else if (type === "aim" || type === "shutter") {
      let u = X(end),
        v = Y(end, 62),
        r = 62 - 27 * q;
      if (type === "aim") {
        ellipse(u, v, r, r, null, "#f3474d", 5);
        for (let j = 0; j < 4; j++) {
          let a = (j * PI) / 2;
          path(
            [
              u + co(a) * r * 0.6,
              v + sn(a) * r * 0.6,
              u + co(a) * r * 1.2,
              v + sn(a) * r * 1.2,
            ],
            null,
            "#ed4141",
            5,
          );
        }
      } else {
        c.save();
        c.translate(u, v);
        c.rotate(q * 0.7);
        for (let i = 0; i < 4; i++) {
          c.rotate(PI * 0.5);
          path([32, 56, 56, 56, 56, 32], null, "#fff", 6);
        }
        c.restore();
        star(u, v, s * 100, "white");
        for (let i = 0; i < 7; i++) {
          let k = (q + i * 0.09) % 1;
          c.fillStyle = i % 2 ? "#ff8743" : "#fff8ad";
          c.fillRect(
            x * (1 - k) + u * k,
            y * (1 - k) + v * k + i * 6 - 22,
            13,
            13,
          );
        }
      }
    } else if (type === "beam" || type === "ball" || type === "tape") {
      let u = X(end),
        v = Y(end, 61);
      if (type === "ball") {
        let m = x * s + u * q,
          n = y * s + v * q - sn(PI * q) * 36;
        ellipse(m, n, 11, 11, f.color, "#fff", 3);
        star(m, n, 9, "white");
      } else if (type === "beam") {
        path([x, y, u, v], null, "#ffeeaa", 10);
        for (let i = -2; i < 3; i++)
          for (let sig of [-1, 1])
            path(
              [
                u + i * 18 - 9,
                v + sig * (29 - 16 * q),
                u + i * 18,
                v + sig * (13 - 16 * q),
                u + i * 18 + 9,
                v + sig * (29 - 16 * q),
              ],
              "#fffadb",
              "#df3455",
              3,
            );
      } else {
        let k = Math.min(1, q * 3),
          a = X(p),
          b = Y(p, 53),
          l = norm(u - a, v - b) * k;
        c.translate(a, b);
        c.rotate(Math.atan2(v - b, u - a));
        c.fillStyle = "#ffce35";
        c.fillRect(0, -9, l, 18);
        c.fillStyle = "#49315a";
        for (let i = 0; i < l; i += 10) c.fillRect(i, -9, 3, 8);
        c.fillRect(l, -11, 7, 22);
        c.strokeStyle = "#fff";
        c.lineWidth = 2;
        c.strokeRect(0, -10, l, 20);
      }
    }
    c.restore();
  }

  function flowArrows(x, y, r, sign) {
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      ctx.save();
      ctx.translate(x + r * co(a), y + r * sn(a) * sn(P));
      ctx.rotate(Math.atan2(sn(a) * sn(P), co(a)) + (sign < 0 ? PI : 0));
      path([0, 0, -18, -12, -12, 0, -18, 12], "#fff", "#0bb3ca", 4);
      ctx.restore();
    }
  }
  // Keep cast effects recognizable even at phone size. Decorations are a
  // function of species and effect age, independent of the battle RNG.
  function signature(p, x, y, s) {
    const id = species(p.form).id,
      c = p.s.color;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.35 + s, 0.35 + s);
    ctx.rotate(0.32 - s * 0.84);
    if (id.includes("clock")) {
      ellipse(0, 0, 14, 14, "#fffbe4", c, 4);
      path([0, -8, 0, 0, 6, 3], null, c, 4);
    } else if (id.includes("bolt")) {
      path([3, -19, -13, 3, -3, 3, -8, 19, 13, -5, 4, -5], "#ffef47", c, 3);
    } else if (id.includes("phone")) {
      path([-8, -17, 8, -17, 8, 17, -8, 17], c, "#fff", 3);
      path([-4, -11, 4, -11, 4, 6, -4, 6], "#97eaff");
      ellipse(0, 11, 2, 2, "#fff");
    } else if (id.includes("umbrella")) {
      path([0, 0, 0, 14, -5, 17, -8, 13], null, "#ffe554", 4);
      path([-16, 3, -9, -8, 0, -12, 10, -8, 16, 3], c, "#fff", 3);
    } else if (id.includes("cream")) {
      path([-11, -2, 0, 19, 11, -2], "#ffbf5e", "#fff", 2);
      ellipse(0, -6, 12, 12, c, "#fff", 3);
    } else if (id.includes("cloud")) {
      for (const v of [-9, 9, 0]) ellipse(v, v ? 1 : -6, 10, 10, "#fff");
      path([-6, 10, -9, 18, 0, 10, -3, 18], null, c, 3);
    } else if (id.includes("bunny")) {
      ellipse(-6, -7, 4, 13, c, "#fff", 3);
      ellipse(6, -7, 4, 13, c, "#fff", 3);
      ellipse(0, 5, 12, 9, c, "#fff", 3);
    } else if (id.includes("cat") || id.includes("panda")) {
      ellipse(0, 6, 11, 8, c, "#fff", 3);
      for (const v of [-12, 0, 12])
        ellipse(v, v ? -6 : -12, 5, 5, c, "#fff", 2);
    } else if (id.includes("crab")) {
      path(
        [-16, -14, -3, -6, 0, 0, 7, -14, 16, -18, 14, 6, 5, 16, -6, 13, -13, 5],
        c,
        "#fff",
        3,
      );
    } else if (id.includes("whale") || id.includes("octo")) {
      path([0, -18, -11, 2, -9, 12, 0, 16, 10, 10, 12, 1], c, "#fff", 3);
      ellipse(5, 5, 3, 4, "#fff");
    } else star(0, 0, 21, "#fff888");
    ctx.restore();
  }
  function forecast(p, info, q) {
    const c = ctx,
      x = X(p),
      y = Y(p);
    if (p.id === 19) {
      ellipse(x, y, 218, 218 * sn(P), "#31dce026", "#8cffff", 4);
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12,
          r = 70 + 137 * (1 - ((3 * q) % 1));
        c.save();
        c.translate(x + r * co(a), y + r * sn(a) * sn(P));
        c.rotate(Math.atan2(sn(a) * sn(P), co(a)));
        path([0, 0, 21, -11, 17, 0, 21, 11], "#f8ffea", "#147ca8", 3);
        c.restore();
      }
    }
    if (p.id === 20) {
      const [from, to] = info.line;
      path([X(from), Y(from), X(to), Y(to)], null, "#ffe47044", 123);
      path([X(from), Y(from), X(to), Y(to)], null, "#ffe585", 4);
      for (let j = 0; j < 5; j++) {
        let k = (j * 0.2 + q) % 1;
        star(
          X(from) + (X(to) - X(from)) * k,
          Y(from) + (Y(to) - Y(from)) * k,
          14,
          "#ffea85",
        );
      }
    }
    if (p.id === 21) {
      const a = info.angle,
        r = 376 - 317 * q;
      c.beginPath();
      c.ellipse(x, y, r, r * sn(P), 0, a + 0.354, a + TAU - 0.354);
      fill(null, "#ffb51a", 17);
      fill(null, "#fff8bd", 6);
      const dx = co(a),
        dy = sn(a) * sn(P);
      path([x, y, x + dx * 304, y + dy * 304], null, "#69f7da", 3);
      star(x + dx * r, y + dy * r, 23, "#76fff0");
    }
  }

  function currentShot() {
    let f = null;
    for (const v of fx)
      if (v.type === "cast" && (!f || !v.p.side || f.p.side)) f = v;
    return f;
  }
  function rate(w) {
    const f = currentShot();
    if (!options.slow) return 1;
    if (f) {
      const a = f.age;
      if (a < 0.19) return 0.52;
      if (
        Math.abs(
          a -
            [0.68, 0.74, 0.1, 0.29, 0.76, 0.31, 0.54, 0, 0.3, 0, 0, 0.77][
              f.p.id
            ],
        ) < 0.105
      )
        return 0.47;
    }
    if (w.pets.some((v) => v.charge && !v.dead && v.charge.until - w.t < 0.46))
      return 0.68;
    return 1;
  }
  function focusShot(w, dt, phase) {
    const f = currentShot(),
      q = f ? limit(f.age / f.d, 0, 1) : 0;
    let k = f ? Math.min(1, q * 8, (1 - q) * 3.7) : 0;
    const factor = options.zoom ? k : 0;
    let x = 0,
      y = 0;
    if (f) {
      const t = f.targets.length === 1 ? f.targets[0] : f.center;
      x = (f.p.x + t.x) * 0.5;
      y = (Y(f.p, 56) + Y(t, 56)) * 0.5 - 350;
    }
    const r = Math.min(1, dt * 17);
    camZoom += (1 + 0.178 * factor - camZoom) * r;
    focusX += (x * factor - focusX) * r;
    focusY += (y * factor - focusY) * r;
    const zoom = phase === "lobby" || !options.zoom ? 1 : camZoom;
    const style =
      "translate(" +
      (-focusX * (zoom - 1)) / 8 +
      "%," +
      (-focusY * (zoom - 1)) / 7 +
      "%) scale(" +
      zoom +
      ")";
    field.style.transform = overlay.style.transform = style;
    const dim = k * (options.focus ? 0.86 : 0);
    root.querySelector(".sky").style.filter = dim
      ? "brightness(" + (1 - 0.45 * dim) + ")"
      : "";
    return { f, dim, q };
  }
  function reticle(p, hero, alpha, t) {
    const c = ctx;
    c.save();
    c.globalAlpha = alpha;
    c.translate(X(p), Y(p) + 4);
    c.scale(1, 0.54);
    const col = hero ? "#ffe654" : p.side ? "#ff4860" : "#38f8eb";
    c.rotate(t * 2);
    for (let j = 0; j < 4; j++) {
      c.rotate(PI / 2);
      c.beginPath();
      c.arc(0, 0, 64, 0.18, 1.18);
      fill(null, col, 7);
      path([67, -9, 56, 0, 67, 9], col, "#fff", 2);
    }
    c.restore();
  }
  function impact(f, q) {
    const c = ctx,
      s = 1 - q,
      u = X(f.at),
      v = Y(f.at, 53);
    c.save();
    c.translate(u, v);
    c.rotate(f.angle);
    c.globalAlpha = s;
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
  function cinematic({ f, q }) {
    const c = ctx,
      x = X(f.p),
      y = Y(f.p, 70);
    c.save();
    let t = f.targets.length === 1 ? f.targets[0] : null;
    if (t && t !== f.p && !t.dead && q < 0.54) {
      const u = X(t),
        v = display(t).drawY || Y(t, 65),
        l = norm(u - x, v - y);
      if (l > 100) {
        c.save();
        c.translate(x, y);
        c.rotate(Math.atan2(v - y, u - x));
        c.globalAlpha = 1 - q;
        for (let i = 50 + ((q * 190) % 24); i < l - 45; i += 24)
          path([i, -8, i + 10, 0, i, 8], null, "#fff873", 5);
        c.restore();
      }
    }
    const intensity = Math.max(0, 1 - q * 2.85);
    if (intensity > 0 && !options.reduced) {
      c.translate(400, 350);
      c.globalAlpha = intensity * 0.78;
      for (let i = 0; i < 44; i++) {
        let a = i * 2.39996,
          l = 315 + 53 * sn(i * 8.21) - intensity * 68;
        c.save();
        c.rotate(a);
        path([510, -10, l, 0, 510, 7], i % 3 ? "#fff" : f.p.s.color);
        c.restore();
      }
    }
    c.restore();
  }
  function resultLine(p, w) {
    if (p.miss) return "落空";
    if (!p.used) return p.dead ? "未放招" : "未使用";
    if (p.canceled) return "被打断";
    if (p.id === 9) return "全队加速";
    if (p.id === 10) return "回血 +" + Math.round(p.heal);
    if (p.id === 2) {
      if (p.savedSkill) return "挡下 " + p.savedSkill + " 次冲击";
      if (p.pulls) return "回拉 " + p.pulls + " 只";
      if (p.blocked) return "挡下 " + p.blocked + " 击";
      if (p.heal) return "回血 +" + Math.round(p.heal);
      return p.guard ? "护盾生效中" : "未挡到攻击";
    }
    if (p.kills.length) return "淘汰 ×" + p.kills.length;
    if (p.stop) return "打断" + catalog[p.stop.form][0];
    if (p.hits.length) {
      if (p.id === 6) return "连击 ×" + p.contacts;
      if (p.id === 1) return "抛飞" + catalog[p.hits[0].form][0];
      if (p.id === 8) return "拉回" + catalog[p.hits[0].form][0];
      return "命中 " + p.hits.length + " 只";
    }
    return w.t - p.castAt < 1.15 && !w.done ? "发动中…" : "未命中";
  }
  function battleHud(w, scene) {
    const a = w.pets.find((p) => p.charge && !p.dead);
    if (a) {
      if (!a.boss) {
        const { targets, center } = plan(w, a);
        const target = a.id === 3 ? a.charge.near : targets[0] || center;
        if ([2, 9, 10, 12].includes(a.id))
          ellipse(X(a), Y(a), 76, 55, null, "#ffe87e", 5);
        else if (a.id === 4 || a.id === 0) {
          const radius = a.id === 4 ? 172 : 207;
          ellipse(
            X(center),
            Y(center),
            radius,
            radius * sn(P),
            "#ff493d18",
            "#ff534a",
            5,
          );
        } else if (target && !target.dead) {
          const u = X(target),
            v = Y(target, 45);
          path([X(a), Y(a, 65), u, v], null, "#ff677797", 6);
          ellipse(u, v, 42, 42, null, "#ff6444", 5);
        }
      }
      let k =
        (a.charge.until - w.t) / (a.boss ? 1.9 : a.id === 11 ? 1.52 : 1.32);
      let x = X(a),
        y = Math.max(112, Y(a, 147));
      ctx.save();
      ctx.translate(x, y);
      path([-58, -8, 58, -8, 58, 8, -58, 8], "#43193b", "#fff", 3);
      path(
        [-55, -5, -55 + 110 * (1 - k), -5, -55 + 110 * (1 - k), 5, -55, 5],
        "#ff4360",
      );
      label(0, -25, "蓄力中", 22, "#fff", "#bd1f45", 6);
      ctx.restore();
    }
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
        if (f && f.age > 0.87 && !side) value = resultLine(caster, w);
        textAt(root.querySelector("b"), value);
      }
    }
  }

  function parry(p, q) {
    const c = ctx,
      x = X(p),
      y = Y(p, 56),
      s = 1 - q;
    c.save();
    c.translate(x, y);
    c.scale(1 + 0.36 * q, 1 + 0.36 * q);
    const wall = c.createRadialGradient(0, 0, 32, 0, 0, 72);
    wall.addColorStop(0, "#37faff03");
    wall.addColorStop(0.8, "#47deff67");
    wall.addColorStop(1, "#b8ffffab");
    ellipse(0, 0, 70, 76, wall, "#fff", 4 * s);
    for (let j = 0; j < 12; j++) {
      const a = (j * TAU) / 12 + q * 0.8,
        r = 77 + sn(q * PI) * 13;
      star(
        co(a) * r,
        sn(a) * r,
        j % 2 ? 7 * s : 15 * s,
        j % 2 ? "#8fffeb" : "#fff7a9",
      );
    }
    c.rotate(0.1);
    path(
      [-24, -48, 0, -58, 24, -48, 21, -20, 0, -5, -21, -20],
      "#048ca7",
      "#fff",
      4,
    );
    path([-10, -35, -2, -26, 11, -42], null, "#ffed63", 6);
    c.restore();
  }
  return {
    drawWorld,
    reset,
    visual,
    rate,
    advance,
    resultLine,
    hitStop,
    showing: (type, side) =>
      fx.some((f) => f.type === type && f.hero?.side === side),
  };
}
