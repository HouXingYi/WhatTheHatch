import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { strict as assert } from "node:assert";
import { mkdirSync } from "node:fs";
const url = pathToFileURL(resolve("p2/index.html")).href;
const b = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
const errors = [];
mkdirSync("test-results", { recursive: true });
try {
  const open = async (width, height) => {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: width < 800,
      offline: true,
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (!r.url().startsWith("file:")) errors.push(r.url());
    });
    p.setDefaultTimeout(5000);
    await p.goto(url);
    return p;
  };
  const p = await open(390, 844);
  const on = (a) => p.locator('[data-do="' + a + '"]');
  const tap = (a) => on(a).tap();
  const wait = (a) => on(a).waitFor();
  const shot = async (name, ms = 100) => {
    await p.waitForTimeout(ms);
    await p.screenshot({ path: "test-results/p2-" + name + ".png" });
  };
  await wait("hatch");
  console.log("startup", await p.evaluate(() => performance.now()));
  await tap("mute");
  await tap("mute");
  await tap("mute");
  await tap("hatch");
  await wait("next");
  console.log("reveal", await p.evaluate(() => performance.now()));
  await shot("first", 1100);
  await p.reload();
  await tap("next");
  for (let i = 0; i < 2; i++) {
    await tap("hatch");
    await tap("skip");
    await tap("next");
  }
  await shot("lab");
  await tap("book");
  await tap("look-clock-panda");
  await tap("like");
  await tap("lab");
  async function fight(mode) {
    await tap("match");
    await tap("arena-" + mode);
    await tap("start");
    if (mode === "wild") {
      await tap("pause");
      await tap("resume");
    }
    const start = Date.now();
    const frameSample = p.evaluate(
      () =>
        new Promise((resolve) => {
          let last = performance.now();
          const frames = [];
          function measure(t) {
            if (t > last) frames.push(t - last);
            last = t;
            if (!document.querySelector("#pad")) {
              const duration = frames.reduce((a, b) => a + b, 0);
              frames.sort((a, b) => a - b);
              resolve({
                fps: Math.round((1000 * frames.length) / duration),
                p95: frames[Math.floor(0.95 * frames.length)],
              });
            } else requestAnimationFrame(measure);
          }
          requestAnimationFrame(measure);
        }),
    );
    let snaps = 0;
    const pad = p.locator("#pad");
    while (await pad.count()) {
      assert(Date.now() - start < 65000);
      const state = await p.evaluate(() => {
        const v = document.querySelector("#pad");
        return v
          ? [
              v.className,
              v.innerText,
              document.querySelector("#hint").innerText,
            ]
          : [];
      });
      if (!state.length) break;
      if (state[0] === "full" || state[1].startsWith("连点")) {
        await p.touchscreen.tap(194, 761);
        await p.waitForTimeout(50);
      } else if (!snaps && state[0] === "ready") {
        snaps++;
        await shot(mode, 0);
      } else await p.waitForTimeout(16);
    }
    await wait("again");
    const result = await p.locator("h1").innerText();
    console.log(mode, result, (Date.now() - start) / 1000, await frameSample);
    return result.includes("成功");
  }
  assert(await fight("wild"));
  await p.reload();
  const balance = await p.locator(".pill").innerText();
  await tap("replay");
  await tap("pause");
  await tap("resume");
  await on("replay").waitFor({ timeout: 60000 });
  assert.equal(await p.locator(".pill").innerText(), balance);
  await tap("next");
  for (const m of ["caldera", "eclipse"]) {
    for (let i = 0; i < 5; i++) {
      if (await fight(m)) break;
      await tap("next");
    }
    await p.reload();
    await tap("recruit");
    await shot(m + "-team");
  }
  await p.reload();
  await tap("book");
  await shot("book");
  await tap("look-eclipse");
  await tap("skill");
  await shot("skill", 1060);
  await tap("deploy");
  await tap("gallery");
  await tap("compare");
  await tap("show-eclipse");
  await tap("spin");
  await shot("compare", 700);
  await tap("back");
  await p.close();
  for (const [w, h] of [
    [320, 568],
    [1320, 810],
  ]) {
    const q = await open(w, h);
    for (const action of [
      "gallery",
      "show-eclipse",
      "compare",
      "compare",
      "show-caldera",
    ]) {
      await q.tap('[data-do="' + action + '"]');
      assert(
        await q.evaluate(() => {
          const c = document.querySelector("#controls");
          return (
            c.clientWidth >= c.scrollWidth - 1 &&
            c.clientHeight >= c.scrollHeight - 1
          );
        }),
      );
    }
    await q.close();
  }
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await b.close();
}
