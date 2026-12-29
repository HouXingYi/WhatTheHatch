// Container units and dynamic viewport sizes are optional on the Android host.
// Measure only on mount & resize. Reading DOM geometry per simulation tick costs input time.
export function fitStage(root: ShadowRoot) {
  const screen = root.getElementById("screen")!;
  const scene = root.querySelector<HTMLElement>(".scene")!;
  if (CSS.supports("width", "1cqw") && CSS.supports("height", "1dvh")) return;
  screen.classList.add("measured");
  const w = scene.clientWidth,
    h = scene.clientHeight;
  for (const id of ["field", "fx"]) {
    const canvas = root.getElementById(id)!;
    canvas.style.width = Math.min(w * 1.04, h * 1.09) + "px";
  }
  const burst = root.querySelector<HTMLElement>(".burst-panel > div");
  if (burst) {
    const size = Math.min(w * 1.01, h * 1.4);
    burst.style.width = size + "px";
    burst.style.height = (size * 326) / 440 + "px";
  }
}
