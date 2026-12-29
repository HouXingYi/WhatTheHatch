// Drive the shipped game at a fixed 60 Hz. Pixel reads here are for motion
// continuity only. Keep timing measurements in hatch-perf free of readbacks.
import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const url = process.argv[2] || pathToFileURL(resolve("game/index.html")).href;
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
const results = [];
try {
  for (const [width, height] of [
    [320, 568],
    [381, 705],
    [1366, 768],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 840,
      offline: url.startsWith("file:"),
    });
    await page.addInitScript(() => {
      let frames = [],
        tick = 0;
      window.requestAnimationFrame = (f) => frames.push(f);
      window.step = () => {
        tick++;
        frames.splice(0).forEach((f) => f((tick * 1000) / 60));
      };
    });
    await page.goto(url);
    for (const name of ["skipIntro", "hatch", "skip"]) {
      await page.waitForFunction(
        (key) => document.querySelector("[data-do=" + key + "]"),
        name,
        { polling: 25, timeout: 5000 },
      );
      if (name !== "skip")
        await page.evaluate((key) => {
          window.step();
          document.querySelector("[data-do=" + key + "]").click();
        }, name);
    }
    const data = await page.evaluate(() => {
      const layers = ["ground", "world", "effects"].map((id) =>
        document.getElementById(id),
      );
      const sample = document.createElement("canvas");
      sample.width = 96;
      sample.height = 96;
      const ctx = sample.getContext("2d", { willReadFrequently: true });
      const world = layers[1],
        gl = world.getContext("webgl");
      const program = gl.getParameter(gl.CURRENT_PROGRAM);
      const frame = gl.getUniformLocation(program, "frame");
      const position = () => {
        const [, y, , size] = gl.getUniform(program, frame);
        return {
          y: ((1 - y) * world.clientHeight) / 2,
          size: (size * world.clientHeight) / 2,
        };
      };
      let previous,
        still = 0,
        longest = 0,
        last;
      for (let i = 1; i <= 300; i++) {
        window.step();
        if (i < 120) continue;
        if (document.querySelector("main.reveal")) {
          const first = position();
          return {
            longest,
            endFrame: i,
            deltaY: Math.abs(first.y - last.y),
            deltaSize: Math.abs(first.size - last.size),
          };
        }
        ctx.clearRect(0, 0, 96, 96);
        for (const layer of layers) ctx.drawImage(layer, 0, 0, 96, 96);
        const pixels = new Uint32Array(
          ctx.getImageData(0, 0, 96, 96).data.buffer,
        );
        still =
          previous && pixels.every((v, k) => v === previous[k]) ? still + 1 : 0;
        longest = Math.max(still, longest);
        previous = pixels;
        if (i >= 207) last = position();
      }
      throw Error("No reveal");
    });
    results.push({ width, height, ...data });
    await page.close();
  }
  console.table(results);
  for (const { longest, deltaY, deltaSize } of results) {
    assert(longest <= 1, "Repeated hatch frames");
    assert(deltaY < 2 && deltaSize < 2, "Silhouette jumped on reveal");
  }
} finally {
  await browser.close();
}
