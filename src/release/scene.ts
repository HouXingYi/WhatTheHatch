import { renderer } from "../p2/renderer";
import { giant as isBoss, pose, creatureMesh } from "../creatures";
import { sceneGeometry, sceneVertex } from "./equipment";
import { incubator, celebrate } from "./fusion";
import { accident } from "./accident";
import { residents, affection } from "./residents";
import { flourish } from "./flourish";
import { card } from "./catalog";
import { miniTool, pixelBudget } from "./pixels";
type Id = string;
const tau = Math.PI * 2,
  { sin, cos, min, max } = Math;
const sat = (n: number) => max(0, min(1, n));
export const el = <T extends HTMLElement = HTMLElement>(sel: string) =>
  document.querySelector<T>(sel)!;
const canvas = (name: string) => el<HTMLCanvasElement>(name);
function makeStage() {
  const world = canvas("#world"),
    gl = renderer(world, sceneGeometry, sceneVertex, isBoss);
  const bg = canvas("#ground").getContext("2d")!,
    fx = canvas("#effects").getContext("2d")!;
  let w = 0,
    h = 0,
    x = 0,
    y = 0,
    t = 0;
  let reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const budget = pixelBudget();
  function clear(time: number, quiet = false, dt = 0) {
    reduced = quiet;
    t = quiet ? 1.34 : time;
    w = world.clientWidth;
    h = world.clientHeight;
    x = w / 2;
    y = h * 0.734;
    budget.sample(dt);
    const d = miniTool
      ? budget.scale(w, h)
      : min(max(devicePixelRatio, 1.5), 2, 1750 / max(w, h));
    const width = Math.round(w * d),
      height = Math.round(h * d);
    // Even writing the same dimension resets a canvas's backing store.
    for (const c of [world, bg.canvas, fx.canvas]) {
      if (c.width !== width) c.width = width;
      if (c.height !== height) c.height = height;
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
  function flash(k: number) {
    if (k <= 0 || reduced) return;
    fx.fillStyle = "rgba(255,251,207," + k * 0.85 + ")";
    fx.fillRect(0, 0, w, h);
  }
  return {
    clear,
    gl,
    bg,
    fx,
    oval,
    glow,
    spark,
    stars,
    shadow,
    flash,
    get t() {
      return t;
    },
    get reduced() {
      return reduced;
    },
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get w() {
      return w;
    },
    get h() {
      return h;
    },
  };
}

export type Rig = ReturnType<typeof makeStage>;

export function stage() {
  const rig = makeStage();
  const { clear, gl, bg, fx, oval, glow, spark, stars, shadow, flash } = rig;
  const incubate = incubator(rig);
  let silhouette: ReturnType<typeof incubate>;
  function machine(...args: Parameters<typeof incubate>) {
    silhouette = incubate(...args);
  }
  const intro = (age: number) => accident(rig, age);
  const { lab, places } = residents(rig);
  const focus = { x: 0, y: 0, r: 0 };
  function touch(x: number, y: number) {
    const side = Math.abs(x - focus.x) / focus.r;
    if (side > 0.61 && y > focus.y - 0.62 * focus.r) return "side";
    return y < focus.y ? "head" : "touch";
  }
  function special(id: Id, a: number, b: number, s: number, p: number) {
    const fire = id === "caldera",
      q = sat((p - 0.61) / 1.36);
    const color = fire
      ? "#ff652a"
      : id === "tide"
        ? "#45edff"
        : id === "midnight"
          ? "#c365ff"
          : "#ffe483";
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
      if (id === "tide") {
        for (let j = 0; j < 6; j++) {
          const f = (q * 2 + 0.12 * j) % 1;
          const w = s * (q < 0.5 ? 2.89 - 2.34 * f : 0.55 + 2.34 * f);
          oval(
            fx,
            a,
            b - 0.286 * s * j,
            w,
            0.27,
            j % 2 ? "#98fff3" : "#efffff",
            3,
          );
          for (let k = 0; k < 11; k++) {
            const angle = k * 2.39 + q * 4;
            oval(
              fx,
              a + cos(angle) * w,
              b + s * (-0.286 * j + 0.48 * sin(angle) - q),
              0.036 * s,
              1.28,
              "#80fff5",
            );
          }
        }
        fx.restore();
        return;
      }
      if (id === "midnight") {
        for (let j = 0; j < 12; j++) {
          const v = q * 3 + (j * tau) / 12;
          spark(
            a + cos(v) * s * 2.32,
            b - 2 * s + sin(v) * s * 2.32,
            s * 0.187,
            "#fff390",
          );
        }
        for (let j = 0; j < 2; j++) {
          const v = sat(2.39 * q - j) * tau;
          fx.beginPath();
          fx.moveTo(a, b - 2 * s);
          fx.lineTo(a + s * 2.29 * cos(v), b - 2 * s + s * 2.29 * sin(v));
          fx.strokeStyle = j ? "#f7c4ff" : "#ffdd5d";
          fx.lineWidth = 6;
          fx.stroke();
        }
      }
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
    firstFive = true,
  ) {
    const { x, y, t, w, h, reduced } = rig;
    const boss = isBoss(id),
      fire = id === "caldera";
    const serial = card(id).slot;
    const s =
      (boss
        ? min(w / 6.23, h / (id === "tide" ? 7.14 : 6.41))
        : min(w / 3.89, h / 4.57)) * zoom;
    const drift = reduced
      ? 0
      : sin(t * (1.6 + (serial % 7) * 0.14) + serial) * 0.037;
    const hatch = mode === "hatch" && !reduced;
    // The first five-star landing has its own short camera arc. It never
    // mutates the orbit controller, so skipping or touching returns control.
    let portrait = 0,
      arc = 0;
    if (hatch && firstFive && star === 5 && age < 1.49) {
      const [startYaw, startPitch] = pose(id);
      const drag =
        Math.abs(startYaw - yaw) +
        Math.abs(startPitch - pitch) +
        Math.abs(1 - zoom);
      portrait =
        sin(Math.PI * sat((age - 0.06) / 1.43)) ** 2 * (1 - sat(drag / 0.55));
      arc = (startYaw > 0 ? -0.31 : 0.31) * portrait;
    }
    const landing = hatch
        ? sat(age / 0.46)
        : mode === "entry" && !reduced
          ? sat(age / 0.794)
          : 1,
      enter = 1 - landing;
    const active = mode === "skill" ? sin(Math.PI * sat(age / 1.78)) : 0;
    const head = mode === "head",
      side = mode === "side",
      pet = head || side || mode === "touch";
    const beat =
      pet && age < 1.18 && !reduced ? sin(Math.PI * sat(age / 1.18)) : 0;
    const act = pet
      ? beat ** 2 * (head ? 0.52 : 1)
      : mode === "entry" || hatch
        ? sin(Math.PI * sat((age - (hatch ? 0.22 : 0.53)) / 1.25)) ** 2
        : active * 0.771;
    // The result panel changes the canvas height on portrait screens.
    // Keep the last screen-space pose, then ease into the new framing.
    if (
      !hatch ||
      silhouette?.id !== id ||
      silhouette.width !== w ||
      age >= 0.32
    )
      silhouette = undefined;
    const blend = silhouette ? 0.5 + 0.5 * cos((Math.PI * age) / 0.32) : 0;
    const targetSize =
      s *
      (1 -
        enter ** 2 * (hatch ? 0.12 : 0.86) +
        active * 0.055 +
        portrait * 0.062 +
        (head ? beat * 0.05 : 0));
    const size =
      targetSize + ((silhouette?.size ?? targetSize) - targetSize) * blend;
    const foot = paper
      ? h * 0.5 + 2 * s
      : y + (id === "eclipse" ? 0.025 * h : 0.007 * h);
    // The long tips of these two tails swing past the right edge during
    // the close-up. Pan with them and keep space above the raised crowns.
    const pan =
      id === "croc-umbrella" || id === "bolt-croc" ? -0.19 * portrait : 0;
    const a = x + (fire ? 0.091 : id === "eclipse" ? -0.15 : pan) * s;
    const targetY =
      foot +
      s * 0.115 * portrait -
      size * (boss ? 2 : 1.26) -
      s *
        (enter * (hatch ? 0.47 : fire ? 3 : 1.7) +
          (boss
            ? id === "midnight"
              ? 0.23 + drift * 2
              : 0
            : (0.138 + 0.039 * (serial % 5)) * act + Math.abs(drift)));
    const b = targetY + ((silhouette?.y ?? targetY) - targetY) * blend;
    Object.assign(focus, { x: a, y: b, r: s * (boss ? 1.76 : 1.1) });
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
      } else if (id === "eclipse") {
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
      yaw +
        drift * (1 - blend) +
        arc +
        (side ? 0.53 * beat * sin(age * 12) : 0) +
        enter *
          (reduced
            ? 0
            : hatch
              ? 0.22
              : fire
                ? -0.52
                : id === "tide"
                  ? -0.96
                  : serial % 2
                    ? 1.36
                    : -2.13),
      pitch -
        portrait * 0.049 +
        (head
          ? 0.23 * beat * sin(age * 9)
          : reduced
            ? 0
            : 0.036 * act * (serial % 4) * sin(age * 9)),
      act,
      active,
      star,
    );
    if (hatch && age < 0.36) {
      flash(0.78 * (1 - sat(age / 0.26)));
      glow(bg, a, b, s * 2.2, star >= 4 ? "#ffcd57" : "#6effec");
    }
    if (hatch) celebrate(rig, star, foot, s, age);
    if (pet && (beat > 0 || (reduced && age < 0.64)))
      affection(rig, mode, a, b, focus.r, reduced ? 0.55 : age);
    const impact = age - (hatch ? 0.37 : 0.68);
    if (
      !reduced &&
      (mode === "entry" || hatch) &&
      impact > 0 &&
      impact < 0.98
    ) {
      const r = impact;
      oval(fx, a, foot, r * s * 3, 0.21, "#fffcd7", 6 * (1 - r));
      stars(a, b, s * (boss ? 2.1 : 1.45), 36, "#ffce56", r);
    }
    if (mode === "skill" && !reduced) {
      if (boss) special(id, a, foot, s, age);
      else flourish(fx, id, a, foot, s, age);
    }
    if (!boss && (star >= 4 || act > 0.1))
      stars(a, b, s * 1.51, star * 5, "#fff160");
  }
  return {
    clear,
    machine,
    hatchGlow(star: number) {
      const { x, h, w } = rig;
      flash(0.78);
      glow(
        bg,
        x,
        h * 0.41,
        min(w, h) * 0.52,
        star >= 4 ? "#ffcd57" : "#6effec",
      );
    },
    prepareHatch(id: string, star: number, budgetMs: number) {
      return gl.prepare(id, star, () => creatureMesh(id, star), budgetMs);
    },
    model,
    lab,
    places,
    intro,
    touch,
    release: gl.clear,
  };
}
