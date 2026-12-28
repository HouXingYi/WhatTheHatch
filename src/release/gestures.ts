type Point = { x: number; y: number };
export function orbit(canvas: HTMLElement, tap: (p: Point) => void) {
  const drag = new Map<number, Point>();
  let yaw = 0,
    pitch = 0.13,
    zoom = 1,
    dist = 0,
    slip = 0,
    spin = false;
  function separation() {
    const [a, b] = Array.from(drag.values());
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function scale(value: number) {
    zoom = Math.min(1.84, Math.max(0.6, value));
  }
  canvas.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 || drag.size >= 2) return;
    canvas.setPointerCapture(ev.pointerId);
    drag.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    spin = false;
    slip = drag.size === 1 ? 0 : 100;
    if (drag.size === 2) dist = separation();
  });
  canvas.addEventListener("pointermove", (ev) => {
    const old = drag.get(ev.pointerId);
    if (!old) return;
    const dx = ev.clientX - old.x,
      dy = ev.clientY - old.y;
    old.x = ev.clientX;
    old.y = ev.clientY;
    slip += Math.abs(dx) + Math.abs(dy);
    if (drag.size === 2) {
      const next = separation();
      if (dist > 1) scale((zoom * next) / dist);
      dist = next;
    } else {
      yaw += dx * 0.013;
      pitch = Math.max(-0.72, Math.min(1.04, pitch + dy * 0.008));
    }
  });
  canvas.addEventListener("pointerup", (ev) => {
    if (drag.delete(ev.pointerId) && slip < 10) {
      const rect = canvas.getBoundingClientRect();
      tap({ x: ev.clientX - rect.left, y: ev.clientY - rect.top });
    }
  });
  canvas.addEventListener("lostpointercapture", (ev) =>
    drag.delete(ev.pointerId),
  );
  canvas.addEventListener(
    "wheel",
    (ev) => {
      ev.preventDefault();
      scale(zoom * Math.exp(-ev.deltaY * 0.001));
    },
    { passive: false },
  );
  return {
    reset(angle: [number, number]) {
      [yaw, pitch] = angle;
      zoom = 1;
      spin = false;
      drag.clear();
    },
    spin() {
      spin = !spin;
    },
    frame(dt: number): [number, number, number] {
      if (spin) yaw += dt * 0.95;
      return [yaw, pitch, zoom];
    },
  };
}
