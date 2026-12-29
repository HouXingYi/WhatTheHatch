// Measure the shipped animation and UI together. Use a fresh, isolated save,
// actual touch input and the real audio graph. Never force a star roll.
import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const desktop = process.argv.includes("--desktop");
const url =
  process.argv.slice(2).find((a) => !a.startsWith("--")) ||
  pathToFileURL(resolve("game/index.html")).href;
const viewport = desktop
  ? { width: 1366, height: 768 }
  : { width: 381, height: 705 };
const rate = desktop ? 1 : 6;
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
const runs = [],
  errors = [];
try {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: desktop ? 1 : 3.2,
    isMobile: !desktop,
    hasTouch: !desktop,
    offline: url.startsWith("file:"),
  });
  page.on("pageerror", (error) => errors.push(error.message));
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate });
  const button = (name) => page.locator('[data-do="' + name + '"]');
  const press = (name) => (desktop ? button(name).click() : button(name).tap());
  await page.goto(url);
  await press("skipIntro");
  for (let i = 0; i < 3; i++) {
    await button("hatch").waitFor();
    await page.waitForTimeout(750);
    await page.evaluate(() => {
      const main = document.querySelector("main");
      // Observe after game callbacks so the first frame includes all its work.
      const frames = {
        charge: [],
        windup: [],
        burst: [],
        reveal: [],
        landing: [],
      };
      let start, reveal, previous;
      function frame() {
        const now = performance.now();
        if (main.classList.contains("shell")) start ??= now;
        if (main.classList.contains("reveal")) reveal ??= now;
        if (start && previous) {
          const phase = reveal
            ? now - reveal < 104
              ? "reveal"
              : "landing"
            : now - start < 2200
              ? "charge"
              : now - start < 2500
                ? "windup"
                : "burst";
          frames[phase].push(Math.round((now - previous) * 10) / 10);
        }
        previous = now;
        if (reveal && now - reveal >= 800) window.hatchIntervals = frames;
        else requestAnimationFrame(frame);
      }
      window.hatchIntervals = null;
      requestAnimationFrame(frame);
    });
    await press("hatch");
    await button("next").waitFor({ timeout: 15000 });
    const handle = await page.waitForFunction(() => window.hatchIntervals);
    const frames = await handle.jsonValue();
    await handle.dispose();
    const name = await page.locator("h1").innerText();
    const stars = (await page.locator(".rare").innerText()).length;
    const summary = {};
    for (const [phase, durations] of Object.entries(frames)) {
      assert(durations.length, name + " missing phase " + phase);
      const sorted = [...durations].sort((a, b) => a - b);
      summary[phase] = {
        count: sorted.length,
        p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
        max: sorted.at(-1),
        over50: sorted.filter((ms) => ms > 50).length,
      };
    }
    runs.push({ name, stars, frames, summary });
    console.log(name, stars + "★", summary);
    if (i < 2) await press("next");
  }
  assert.deepEqual(errors, []);
  mkdirSync("test-results", { recursive: true });
  writeFileSync(
    desktop
      ? "test-results/hatch-desktop.json"
      : "test-results/hatch-perf.json",
    JSON.stringify(
      { chrome: browser.version(), viewport, rate, runs },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
