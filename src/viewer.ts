import { stage } from "./model/stage";
import { samples } from "./model/index";
export function viewer(
  canvas: HTMLCanvasElement,
  fail: (reason: string) => void,
) {
  let scene = stage(canvas),
    id = "",
    star = 1,
    six = false;
  let yaw = 0,
    pitch = 0,
    raf = 0,
    elapsed = 0,
    triggered = -10,
    last = 0,
    spin = false,
    paused = false,
    losses = 0,
    lost = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let drag:
    | { x: number; y: number; yaw: number; pitch: number; pointer: number }
    | undefined;
  function stop() {
    cancelAnimationFrame(raf);
    raf = last = 0;
  }
  function paint() {
    if (id && !lost) scene.draw(elapsed, yaw, pitch, elapsed - triggered);
  }
  function tick(now: number) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    elapsed += dt;
    last = now;
    if (spin && !drag) yaw += dt * 0.89;
    paint();
    resume();
  }
  function resume() {
    if (
      raf ||
      !id ||
      lost ||
      document.hidden ||
      paused ||
      (reduced && !spin && elapsed - triggered > 1.04 && !six)
    )
      return;
    raf = requestAnimationFrame(tick);
  }
  function face(angle: number) {
    yaw = angle;
    pitch = samples[id].pitch;
    spin = false;
    paint();
  }
  function act() {
    triggered = elapsed;
    paused = false;
    resume();
  }
  function select(key: string, rank: number, multi = false) {
    const changed = key !== id;
    id = key;
    star = rank;
    six = multi;
    if (changed) {
      yaw = samples[id].yaw;
      pitch = samples[id].pitch;
      spin = false;
      triggered = -10;
    }
    if (lost) return [];
    const stats = scene.select(id, star, multi);
    paint();
    resume();
    return stats;
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button || !id || drag) return;
    drag = { x: e.clientX, y: e.clientY, yaw, pitch, pointer: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (drag?.pointer !== e.pointerId) return;
    yaw = drag.yaw + (e.clientX - drag.x) * 0.016;
    pitch = Math.max(
      -0.55,
      Math.min(0.8, drag.pitch + (e.clientY - drag.y) * 0.009),
    );
    paint();
  });
  canvas.addEventListener("pointerup", (e) => {
    if (drag?.pointer !== e.pointerId) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) act();
    drag = undefined;
  });
  canvas.addEventListener("lostpointercapture", () => {
    drag = undefined;
  });
  document.addEventListener("visibilitychange", () =>
    document.hidden ? stop() : resume(),
  );
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    lost = true;
    stop();
    fail("图形上下文丢失，可切换到二维审稿或刷新重试。");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    if (++losses > 2) return;
    try {
      scene = stage(canvas);
      lost = false;
      if (id) select(id, star, six);
      fail("");
    } catch {
      lost = true;
      fail("恢复失败，请刷新后重试。");
    }
  });
  return {
    select,
    act,
    face,
    rotate() {
      spin = !spin;
      paused = false;
      resume();
      return spin;
    },
    pause() {
      paused = !paused;
      if (paused) stop();
      else resume();
      return paused;
    },
    hide() {
      stop();
      id = "";
      drag = undefined;
      scene.clear();
      paused = spin = false;
    },
  };
}
