import { card } from "./catalog";
import type { Save } from "./progress";
// Use the current frame while the drawing buffer is still available.
// Only procedurally drawn pixels are included, even when played over file://.
export function poster(
  world: HTMLCanvasElement,
  id: string,
  s: Save,
  star: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 840;
  canvas.height = 1110;
  const ctx = canvas.getContext("2d")!,
    obj = card(id),
    f = s.book[id];
  const accent = obj.gate ? "#ffca59" : "#9dfff0";
  const grad = ctx.createLinearGradient(0, 0, 678, 1110);
  grad.addColorStop(0, obj.gate ? "#151c46" : "#073c5d");
  grad.addColorStop(0.55, obj.gate ? "#655080" : "#1ab3b2");
  grad.addColorStop(1, "#062448");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 840, 1110);
  function text(v: string, y: number, size: number, c = "#ffffff", x = 420) {
    ctx.font = "bold " + size + 'px "Microsoft Yahei",sans-serif';
    ctx.fillStyle = c;
    ctx.textAlign = "center";
    ctx.fillText(v, x, y, 722);
  }
  for (let j = 0; j < 50; j++) {
    const x = ((j * 127) % 740) + 50,
      y = ((j * 89) % 465) + 213;
    text("✦", y, 9 + (j % 21), "#fffadd99", x);
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, 796, 1066);
  for (const r of [277, 291, 316]) {
    ctx.beginPath();
    ctx.arc(420, 451, r, 0, Math.PI * 2);
    ctx.strokeStyle = "#fffcee64";
    ctx.stroke();
  }
  text(
    "未 发 现 物 种 研 究 所     /     NO. " +
      String(obj.slot).padStart(3, "0"),
    86,
    27,
    accent,
  );
  text(obj.pair, 145, 31);
  const ratio = Math.min(822 / world.width, 807 / world.height);
  const w = world.width * ratio,
    h = world.height * ratio;
  ctx.drawImage(world, (840 - w) / 2, 434 - h * 0.534, w, h);
  text(obj.gate ? "✦　神 兽　✦" : "★".repeat(star), 777, 39, accent);
  text(obj.name, 858, 67);
  const chars = Array.from(obj.idea);
  for (let i = 0; i < chars.length; i += 24)
    text(chars.slice(i, i + 24).join(""), 922 + Math.floor(i / 24) * 39, 27);
  text(
    s.nickname + "　·　" + new Date(f.found).toLocaleDateString() + " 首次发现",
    1042,
    24,
    accent,
  );
  return canvas.toDataURL("image/png");
}
