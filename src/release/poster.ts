import { entries } from "./journalEntries";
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
  const { story, note } = entries[id];
  const lines: string[] = [];
  for (const paragraph of story.split(/\n+/)) {
    const chars = Array.from(paragraph);
    while (chars.length) {
      let n = 26;
      if (chars.length > n && chars.length < 33)
        n = Math.ceil(chars.length / 2);
      while (chars.length > n && /^[。！？，、…」”]$/.test(chars[n])) n++;
      lines.push(chars.splice(0, n).join(""));
    }
  }
  const footer = 922 + lines.length * 39;
  canvas.height = footer + 223;
  const ctx = canvas.getContext("2d")!,
    obj = card(id),
    f = s.book[id];
  const accent = obj.gate ? "#ffca59" : "#9dfff0";
  const grad = ctx.createLinearGradient(0, 0, 678, canvas.height);
  grad.addColorStop(0, obj.gate ? "#151c46" : "#073c5d");
  grad.addColorStop(0.55, obj.gate ? "#655080" : "#1ab3b2");
  grad.addColorStop(1, "#062448");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 840, canvas.height);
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
  ctx.strokeRect(22, 22, 796, canvas.height - 44);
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
  lines.forEach((line, i) => text(line, 925 + i * 39, 26));
  ctx.fillStyle = "#07193750";
  ctx.fillRect(52, footer + 1, 736, 88);
  text("研究员手记", footer + 33, 20, accent);
  text(note, footer + 70, 26);
  text(
    s.nickname + "　·　" + new Date(f.found).toLocaleDateString() + " 首次发现",
    footer + 154,
    24,
    accent,
  );
  return canvas.toDataURL("image/png");
}
