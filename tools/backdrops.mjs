import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";
const b = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
try {
  const p = await b.newPage();
  for (const [id, path] of Object.entries({
    tide: "assets/tide",
    midnight: "assets/midnight",
    island: "review/art/6",
    lab: "p2/art/lab",
    caldera: "p2/art/caldera",
    eclipse: "p2/art/eclipse",
  })) {
    const image = readFileSync(path + ".png").toString("base64");
    const data = await p.evaluate(async (url) => {
      const img = new Image();
      img.src = "data:image/png;base64," + url;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d").drawImage(img, 0, 0);
      return c.toDataURL("image/webp", 0.913);
    }, image);
    writeFileSync(
      "game/art/" + id + ".webp",
      Buffer.from(data.split(",")[1], "base64"),
    );
  }
} finally {
  await b.close();
}
