import { renderer } from "./renderer";
import { isBoss, type Id, info, tier, rank, skill } from "./content";
import { type Save } from "./progress";
import type { Fight } from "./battle";
const tau = Math.PI * 2,
  { sin, cos, min, max } = Math;
const sat = (n: number) => max(0, min(1, n));
export const el = <T extends HTMLElement = HTMLElement>(sel: string) =>
  document.querySelector<T>(sel)!;
const canvas = (name: string) => el<HTMLCanvasElement>(name);
export function stage() {
  const world = canvas("#world"),
    gl = renderer(world);
  const bg = canvas("#ground").getContext("2d")!,
    fx = canvas("#effects").getContext("2d")!;
  let w = 0,
    h = 0,
    x = 0,
    y = 0,
    t = 0;
  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  function clear(time: number) {
    t = time;
    w = world.clientWidth;
    h = world.clientHeight;
    x = w / 2;
    y = h * 0.734;
    const d = min(max(devicePixelRatio, 1.5), 2, 1750 / max(w, h));
    for (const c of [world, bg.canvas, fx.canvas]) {
      if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) {
        c.width = Math.round(w * d);
        c.height = Math.round(h * d);
      }
    }
    for (const c of [bg, fx]) {
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, w, h);
    }
    gl.start();
  }
  function oval(
    c: CanvasRenderingContext2D,
    a: number,
    b: number,
    r: number,
    k: number,
    color: string,
    width = 0,
    start = 0,
    end = tau,
  ) {
    c.beginPath();
    c.ellipse(a, b, r, r * k, 0, start, end);
    if (width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function glow(
    c: CanvasRenderingContext2D,
    a: number,
    b: number,
    r: number,
    color: string,
  ) {
    const g = c.createRadialGradient(a, b, 0, a, b, r);
    g.addColorStop(0, color + "c0");
    g.addColorStop(1, color + "00");
    c.fillStyle = g;
    c.fillRect(a - r, b - r, r * 2, r * 2);
  }
  function spark(a: number, b: number, r: number, color: string) {
    fx.save();
    fx.translate(a, b);
    fx.scale(r, r);
    fx.fillStyle = color;
    fx.beginPath();
    fx.moveTo(0, -1);
    for (let i = 0; i < 4; i++) {
      fx.quadraticCurveTo(0.09, -0.09, 0.72, 0);
      fx.rotate(Math.PI / 2);
    }
    fx.fill();
    fx.restore();
  }
  function stars(
    a: number,
    b: number,
    r: number,
    n: number,
    color: string,
    burst = -1,
  ) {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      const angle = i * 2.39996 + t * 0.154,
        q =
          burst < 0
            ? (i * 0.618 + t * 0.467) % 1
            : sat(burst * (1.2 + 0.187 * sin(i)));
      const scale = sin(q * Math.PI) * min(1, w / 612);
      spark(
        a + cos(angle) * r * (0.7 + q * 0.46),
        b + sin(angle) * r * (0.51 + q * 0.57),
        scale * (5 + (i % 7)),
        i % 2 ? color : "#ffffea",
      );
    }
  }
  function shadow(a: number, b: number, r: number) {
    oval(bg, a, b, r, 0.18, "#15163e26");
    oval(bg, a, b, r * 0.71, 0.154, "#140d393f");
  }
  function machine(age: number, yaw: number) {
    const s = min(w * 0.215, h * 0.17),
      shake = sat(age / 1.32),
      burst = age - 1.34;
    shadow(x, y, s * 1.74);
    gl.draw("pod", x, y - s * 1.17, s, t, t * 0.216, 0.267);
    const ey = y - s * (1.766 + 0.081 * sin(t * 2.27));
    glow(bg, x, ey, s * 1.95, "#c2ffff");
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3 + t * 1.49;
      oval(
        sin(a) > 0 ? fx : bg,
        x,
        ey + s * 0.178,
        s * 1.248,
        0.218,
        "#edfffa",
        2,
        a,
        a + 1.035,
      );
      spark(
        x + cos(a) * 1.248 * s,
        ey + s * (0.178 + 0.273 * sin(a)),
        s * 0.088,
        "#ffffcf",
      );
    }
    if (burst < 0) {
      gl.draw(
        "egg",
        x + s * 0.064 * shake * sin(t * 55),
        ey,
        s * (1 + 0.093 * shake),
        t,
        yaw + 0.117 * sin(t) + shake * shake * 8,
        0.084,
      );
      if (age > 0.015) {
        for (let j = 0; j < 3; j++)
          oval(
            fx,
            x,
            ey,
            s * (1.53 - ((shake * 2 + j / 3) % 1) * 0.65),
            1,
            "#fffcca8a",
            3,
          );
        glow(fx, x, ey, s * 1.4 * shake, "#fff789");
      }
    } else {
      const p = sat(burst / 0.51);
      gl.draw("egg", x, ey, s * (1.08 - p * 0.89), t, yaw + 8, 0.084, p);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4;
        fx.save();
        fx.translate(
          x + cos(a) * s * (0.5 + 1.56 * p),
          ey + s * (sin(a) * p - 2.6 * p + 4.3 * p * p),
        );
        fx.rotate(a + p * 6);
        fx.fillStyle = i % 3 ? "#fff1c9" : "#4de9ce";
        fx.scale((1 - p) * s, (1 - p) * s);
        fx.beginPath();
        fx.moveTo(-0.2, -0.12);
        fx.lineTo(0.159, -0.17);
        fx.lineTo(0.21, 0.135);
        fx.lineTo(-0.067, 0.24);
        fx.fill();
        fx.restore();
      }
      stars(x, ey, s * 1.83, 36, "#ffd043", p);
      flash(0.57 * (1 - sat(burst * 3.3)));
    }
    stars(x, ey, s * 1.4, 15, "#fff1ac");
  }
  function flash(k: number) {
    if (k <= 0 || reduced) return;
    fx.fillStyle = "rgba(255,251,207," + k * 0.85 + ")";
    fx.fillRect(0, 0, w, h);
  }
  function special(id: Id, a: number, b: number, s: number, p: number) {
    const fire = id === "caldera",
      q = sat((p - 0.61) / 1.36);
    const color = fire ? "#ff652a" : "#ffe483";
    if (p < 0 || p > 2.1) return;
    const pressure = sin(Math.PI * sat(p / 0.739));
    glow(bg, a, b - s * 1.72, s * 3, color);
    for (let i = 0; i < 3; i++) {
      const r = (0.3 + sat((p - i * 0.115) / 0.7) * 2.26) * s;
      oval(bg, a, b, r, 0.24, color, 2 + pressure * 4);
    }
    if (q <= 0) return;
    flash(0.49 * max(0, 1 - q * 6));
    fx.save();
    fx.globalAlpha = 1 - q * q;
    if (fire) {
      for (let i = 0; i < 26; i++) {
        const k = sat(q * 1.41 - (0.31 * (i % 6)) / 5),
          dx = (i % 2 ? 1 : -1) * (0.53 + (2.78 * ((i * 17) % 26)) / 26);
        const px = a + dx * k * s,
          py = b - s * (3.16 + 7.25 * k * (1 - k) - 3.34 * k * k);
        glow(fx, px, py, 0.35 * s, "#ff5500");
        oval(fx, px, py, 0.066 * s, 1.23, "#fffc83");
        if (k > 0.79) {
          const j = (k - 0.79) * 4.76;
          glow(fx, px, b, s * 0.86 * j, "#ff652a");
          spark(px, b - 0.61 * s * j, 0.98 * s * j, "#fff581");
        }
      }
    } else {
      const rad = s * (0.51 + 3.9 * (1 - q) ** 2);
      for (let i = 0; i < 18; i++) {
        const angle = q * 2 + (i * tau) / 18;
        oval(
          fx,
          a,
          b - 1.91 * s,
          rad,
          1,
          i % 2 ? "#fff8c4" : "#ffcb46",
          4,
          angle,
          angle + 0.302,
        );
        spark(
          a + cos(angle) * rad,
          b - 1.91 * s + sin(angle) * rad,
          s * (i % 3 ? 0.09 : 0.223),
          "#fff0ae",
        );
      }
      if (q > 0.52) {
        oval(fx, a, b - 1.91 * s, s * (q - 0.52) * 8, 1, "#fff8dc", 9);
        stars(a, b - 1.91 * s, s * 3, 50, color, (q - 0.52) * 2);
      }
    }
    fx.restore();
  }
  function model(
    id: Id,
    star: number,
    yaw: number,
    pitch: number,
    zoom: number,
    age: number,
    mode: string,
    paper: boolean,
  ) {
    const boss = isBoss(id),
      fire = id === "caldera";
    const s = (boss ? min(w / 6.14, h / 6.39) : min(w / 3.72, h / 4.53)) * zoom;
    const landing = mode === "entry" ? sat(age / 0.794) : 1,
      enter = 1 - landing;
    const active = mode === "skill" ? sin(Math.PI * sat(age / 1.78)) : 0;
    const act =
      mode === "touch" || mode === "entry"
        ? sin(Math.PI * sat((age - (mode === "entry" ? 0.53 : 0)) / 1.25)) ** 2
        : active * 0.771;
    const size = s * (1 - enter ** 2 * 0.86 + active * 0.055);
    const foot = paper
      ? h * 0.5 + 2 * s
      : y + (id === "eclipse" ? 0.025 * h : 0.007 * h);
    const a = x + (fire ? 0.091 : boss ? -0.15 : 0) * s;
    const b =
      foot -
      size * (boss ? 2 : 1.26) -
      s * (enter * (fire ? 3 : 1.7) + (boss ? 0 : 0.194 * act));
    shadow(x, foot, s * (boss ? 1.97 : 1.24) * (1 - enter * 0.63));
    if (enter && boss) glow(bg, a, b, s * 2.8, fire ? "#ff9f37" : "#fff799");
    if (!paper && boss) {
      stars(x, b, s * 2.69, 17, fire ? "#ffac43" : "#ffe784");
      if (fire) {
        const vent = a - 0.75 * sin(yaw) * size,
          top = b - size * (1.21 + 0.76 * cos(yaw) * sin(pitch));
        glow(fx, vent, top - 0.282 * size, size * 0.644, "#ff6500");
        for (let i = 0; i < 28; i++) {
          const q = (t * (0.722 + 0.12 * cos(i)) + i * 0.618) % 1;
          const px = vent + sin(i * 11.3) * size * q * 1.55,
            py = top - size * q * (3.8 - 4.26 * q);
          oval(
            fx,
            px,
            py,
            size * 0.047 * (1 - q),
            1.35,
            i % 2 ? "#ffbe12" : "#ff571a",
          );
        }
      } else {
        const sun = a + sin(yaw) * size;
        glow(bg, sun, b - 0.732 * size, 1.98 * size, "#ffce47");
        const tail = a - 2.24 * sin(yaw) * size,
          ty = b - 0.61 * size;
        if (mode === "touch" && age < 1.68) {
          const phase = age / 1.68,
            px = sun + (tail - sun) * phase,
            py = ty - sin(phase * Math.PI) * s * 1.15;
          for (let j = 1; j <= 16; j++) {
            const q = max(0, phase - j * 0.018);
            oval(
              fx,
              sun + (tail - sun) * q,
              ty - sin(q * Math.PI) * s * 1.15,
              (s * 0.037 * (17 - j)) / 16,
              1,
              "#ffdf68",
            );
          }
          glow(fx, px, py, s * 0.26, "#ffdf68");
          spark(px, py, s * 0.174, "#fff6b4");
        }
      }
    }
    gl.draw(
      id,
      a,
      b,
      size,
      t,
      yaw + enter * (fire ? -0.52 : 2.3),
      pitch,
      act,
      active,
      star,
    );
    if (mode === "entry" && age > 0.68 && age < 1.66) {
      const r = age - 0.68;
      oval(fx, a, foot, r * s * 3, 0.21, "#fffcd7", 6 * (1 - r));
      stars(a, b, s * (boss ? 2.1 : 1.45), 36, "#ffce56", r);
    }
    if (mode === "skill" && boss) special(id, a, foot, s, age);
    if (!boss && (star >= 4 || act > 0.1))
      stars(a, b, s * 1.51, star * 5, "#fff160");
  }
  const places: { x: number; y: number; id: Id; r: number }[] = [];
  function lab(s: Save) {
    places.length = 0;
    for (const i of [0, 2, 1]) {
      const id = s.team[i],
        big = isBoss(id),
        r = min(w * 0.144, h * 0.148),
        a = x + (i - 1) * min(w * 0.31, h * 0.33),
        b = y + (i === 1 ? 0.048 : -0.056) * h;
      const k = r * (big ? 0.436 : 0.655),
        local = t + i * 10;
      const hop = 0.19 * max(0, sin(local * 2) - 0.46);
      shadow(a, b, r * 0.802);
      gl.draw(
        id,
        a,
        b - k * (big ? 2 : 1.26) - hop * r,
        k,
        local,
        (1 - i) * 0.66 + 0.214 * sin(local),
        0.142,
        max(0, sin(local * 1.44)) ** 9,
        0,
        s.book[id]!.star,
        true,
      );
      places.push({ x: a, y: b - r * 0.77, id, r });
    }
  }
  function battle(f: Fight, s: Save, replay: boolean) {
    const r = min(w * 0.437, h * 0.399),
      k = min(0.99, (h * 0.348) / r),
      cy = h * 0.536;
    const X = (n: number) => x + r * n,
      Y = (n: number) => cy + r * k * n;
    bg.fillStyle = "#08254461";
    bg.fillRect(0, 0, w, h);
    oval(bg, x, cy, r * f.radius, k, "#12435ecf");
    oval(bg, x, cy, r * f.radius, k, "#ffda72", 4);
    for (let i = 1; i < 5; i++)
      oval(bg, x, cy, (r * f.radius * i) / 5, k, "#dcfff735", 1);
    const danger = f.danger,
      cue = f.cue;
    if (danger) {
      const { boss, spots, angle } = danger;
      if (boss.id === "caldera")
        spots.forEach((v, i) => {
          if (f.charge < i * 0.134) return;
          oval(bg, X(v.x), Y(v.y), r * 0.29, k, "#ff55297a");
          oval(fx, X(v.x), Y(v.y), r * 0.29, k, "#ffb042", 2);
          oval(bg, X(v.x), Y(v.y), r * 0.29 * f.charge, k, "#fff580", 3);
        });
      else {
        const a = X(boss.x),
          b = Y(boss.y);
        oval(
          fx,
          a,
          b,
          r * (1.341 - f.charge),
          k,
          "#ffdf67",
          5,
          angle + 0.385,
          angle + tau - 0.385,
        );
        spark(
          a + cos(angle) * r * 0.45,
          b + sin(angle) * r * k * 0.45,
          15,
          "#95fff6",
        );
      }
    }
    const live = f.units.filter((v) => v.hp > 0).sort((a, b) => a.y - b.y);
    if (cue) {
      bg.strokeStyle = "#ffdf58";
      bg.lineWidth = 4;
      bg.beginPath();
      bg.moveTo(X(cue.unit.x), Y(cue.unit.y));
      bg.lineTo(X(cue.target.x), Y(cue.target.y));
      bg.stroke();
    }
    for (const v of live) {
      const a = X(v.x),
        b = Y(v.y),
        big = isBoss(v.id),
        sz = r * (v.big ? 0.133 : big ? 0.072 : 0.109);
      const width = v.big ? r * 0.519 : r * 0.278,
        top = b - (big ? 4.15 : 2.57) * sz;
      const color = v.foe ? "#ff7467" : "#52ffdd";
      const damage = max(0, (v.hurt - f.tick) / 13);
      oval(bg, a, b, width * 0.65, 0.427, color + "70");
      oval(bg, a, b, width * 0.65, 0.427, color, 2);
      if (v.shield > f.tick) oval(fx, a, b - sz, width * 0.72, 1, "#93ffff", 3);
      if (cue && [cue.unit, cue.target].includes(v))
        oval(
          fx,
          a,
          b,
          width * 0.72,
          0.399,
          cue.unit === v ? "#fff374" : "#ff9573",
          3,
        );
      const attack = sat((v.delay - f.tick) / 18);
      gl.draw(
        v.id,
        a,
        b - sz * (big ? 2 : 1.26) - damage * sz * 0.38,
        sz,
        t,
        v.foe ? -1.078 : 1.078,
        0.243,
        attack,
        danger?.boss === v ? f.charge : attack,
        v.foe ? 1 : s.book[v.id]!.star,
        true,
      );
      if (damage) spark(a, b - sz, width * 0.51 * damage, "#fff4bc");
      if (attack > 0) {
        oval(fx, a, b, width * (1.4 - attack), 0.48, "#fffabb", attack * 3);
        if (v.big && v.id === "caldera" && f.feedback.includes("焰冠喷发")) {
          for (const u of live)
            if (!u.foe && u.hurt >= f.tick) {
              glow(fx, X(u.x), Y(u.y) - sz, sz * 2.2, "#ff5b16");
              spark(X(u.x), Y(u.y) - sz, sz * 1.31, "#fff48d");
            }
        }
        if (isBoss(v.id) && v.id === "eclipse")
          oval(fx, a, b, r * (1.18 - attack), k, "#fff17a", 2);
      }
      fx.fillStyle = "#122645";
      fx.fillRect(a - width / 2 - 2, top - 7, width + 4, 8);
      fx.fillStyle = color;
      fx.fillRect(a - width / 2, top - 5, (width * v.hp) / v.max, 4);
      if (cue?.unit === v) {
        fx.fillStyle = "#fff074";
        fx.textAlign = "center";
        fx.font = "bold 14px sans-serif";
        fx.fillText("▼", a, top - 10);
      }
    }
    // Avoid invalidating the live region and reflowing text on every frame.
    function update(selector: string, value: string) {
      const node = el(selector);
      if (node.textContent !== value) node.textContent = value;
    }
    update(
      "#timer",
      (replay
        ? "回放"
        : "我方 " +
          live.filter((v) => !v.foe).length +
          "　对方 " +
          live.filter((v) => v.foe).length) +
        "　·　" +
        Math.ceil(40 - f.tick / 60) +
        " 秒",
    );
    const pad = el("#pad");
    const ms = cue ? f.time - cue.start : 0,
      id = cue?.unit.id;
    const level = id ? rank(id, ms, cue!.count) : 0,
      kind = id ? tier(id) : "";
    update(
      "#prompt",
      id ? info(id).name + " · " + info(id).move : f.feedback || "自动追击中",
    );
    update("#tip", id ? skill[id] : "青色为我方，红色为对手");
    const text =
      kind === "tap"
        ? "连点 " + cue!.count + "/7"
        : level >= 2
          ? level === 3
            ? "完美区"
            : "现在按"
          : kind === "green"
            ? ms > 1325
              ? "快按"
              : "等变绿"
            : kind === "circle"
              ? ms > 1325
                ? "快按"
                : "等合圈"
              : replay
                ? "回放中"
                : "蓄力中";
    update("#pad b", text);
    const style = level === 3 ? "full" : level === 2 ? "ready" : "";
    if (pad.className !== style) pad.className = style;
    document
      .querySelector("#ring")!
      .setAttribute(
        "r",
        String(
          kind === "tap" ? 14 + cue!.count * 3 : kind ? 55 - ms / 52.5 : 45,
        ),
      );
    return danger
      ? danger.boss.id === "caldera"
        ? "焰冠喷发 · 打断或开盾"
        : "日冕收缩 · 击退或开盾"
      : f.feedback || "蓝方追击中 · 出界淘汰";
  }
  return { clear, lab, model, machine, battle, places };
}
