import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync("test-results", { recursive: true });
const b = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
try {
  const data = { chrome: b.version(), screens: [] };
  for (const [width, height, deviceScaleFactor] of [
    [1320, 810, 1],
    [390, 844, 2],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      deviceScaleFactor,
      isMobile: width < 800,
      offline: true,
    });
    const click = (a) => p.tap('[data-do="' + a + '"]');
    const shot = async (name, ms = 0) => {
      await p.waitForTimeout(ms);
      await p.screenshot({ path: "test-results/p2-" + name + width + ".png" });
    };
    await p.goto(pathToFileURL(resolve("p2/index.html")).href, {
      waitUntil: "domcontentloaded",
    });
    await p.waitForSelector('[data-do="hatch"]');
    const stats = {
      width,
      height,
      deviceScaleFactor,
      startup: await p.evaluate(() => performance.now()),
      scenes: [],
    };
    data.screens.push(stats);
    await shot("mix", 300);
    await click("gallery");
    for (const id of ["caldera", "eclipse"]) {
      if (id === "eclipse") await click("show-eclipse");
      await p.waitForTimeout(2020);
      await shot(id);
      const perf = await p.evaluate(
        () =>
          new Promise((resolve) => {
            let last = performance.now(),
              start = last;
            const frames = [];
            function frame(t) {
              if (t > last) frames.push(t - last);
              last = t;
              if (t - start >= 2500) {
                frames.sort((a, b) => a - b);
                resolve({
                  fps: Math.round((frames.length * 1000) / (t - start)),
                  p95: frames[Math.floor(frames.length * 0.95)],
                  long: frames.filter((v) => v > 50).length,
                });
              } else requestAnimationFrame(frame);
            }
            requestAnimationFrame(frame);
          }),
      );
      stats.scenes.push({ id, ...perf });
      await click("skill");
      await shot(id + "-fx", 1000);
      await click("compare");
      await shot(id + "-ref", 260);
      await click("compare");
    }
    console.log(stats);
    await p.close();
  }
  writeFileSync("test-results/p2-perf.json", JSON.stringify(data, null, 2));
} finally {
  await b.close();
}
