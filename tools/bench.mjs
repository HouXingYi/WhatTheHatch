import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { transformSync } from "esbuild";
import { gzipSync } from "node:zlib";
const file = (p) => pathToFileURL(resolve(p)).href;
const b = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
mkdirSync("test-results", { recursive: true });
const data = { chrome: b.version(), modules: {} };
const stats = (values) => {
  const sorted = values.slice().sort((a, b) => a - b);
  return {
    n: sorted.length,
    p50: +sorted[Math.floor(values.length * 0.5)].toFixed(2),
    p95: +sorted[Math.ceil(values.length * 0.95) - 1].toFixed(2),
    max: +sorted[sorted.length - 1].toFixed(2),
  };
};
async function frames(p, count) {
  return p.evaluate(async (count) => {
    const gaps = [];
    let last = 0;
    while (gaps.length < count) {
      const t = await new Promise((r) => requestAnimationFrame(r));
      if (last) gaps.push(t - last);
      last = t;
    }
    return gaps;
  }, count);
}
try {
  const opts = {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    offline: true,
  };
  for (const name of ["panda", "croc", "umbrella"]) {
    const code = transformSync(
      readFileSync("src/model/" + name + ".ts", "utf8"),
      { loader: "ts", minify: true, target: "chrome61" },
    ).code;
    data.modules[name] = [Buffer.byteLength(code), gzipSync(code).length];
  }
  const first = [],
    visible = [];
  for (let i = 0; i < 3; i++) {
    const p = await b.newPage(opts);
    await p.goto(file("prototype/first-boss/index.html"));
    const button = p.locator("[data-a=make]");
    await button.waitFor();
    first.push(await p.evaluate(() => performance.now()));
    await button.tap();
    await p.locator(".moveInfo").waitFor();
    visible.push(await p.evaluate(() => performance.now()));
    await p.close();
  }
  data.v19 = { defaultReady: first, reveal: visible };
  if (process.argv.includes("--round")) {
    const game = await b.newPage(opts);
    const tap = (name) =>
      game
        .locator('[data-a="' + name + '"]:visible')
        .last()
        .tap();
    await game.goto(file("prototype/first-boss/index.html"));
    for (let i = 0; i < 3; i++) {
      if (i) await tap("newMix");
      await tap("make");
      await game.locator(".moveInfo").waitFor();
    }
    await tap("battle");
    const start = await game.evaluate(() => performance.now());
    await tap("go");
    const gaps = frames(game, 600);
    const result = game.locator(".result");
    let taps = 0;
    while (!(await result.isVisible())) {
      if ((await game.evaluate(() => performance.now())) - start > 110000)
        throw Error("round timeout");
      const target = game.locator(
        "#cue:visible,#actionPad.mash:visible,#actionPad.match:visible",
      );
      if (await target.count()) {
        const box = await target
          .first()
          .boundingBox({ timeout: 350 })
          .catch(() => null);
        if (box) {
          await game.touchscreen.tap(
            box.x + box.width / 2,
            box.y + box.height / 2,
          );
          taps++;
        }
      }
      await game.waitForTimeout(85);
    }
    data.v19.round = {
      wall: Math.round((await game.evaluate(() => performance.now())) - start),
      taps,
      summary: await result.innerText(),
      frameMs: stats(await gaps),
    };
    await game.close();
  }
  const p = await b.newPage(opts);
  await p.goto(file("review/index.html"));
  data.renderer = await p.evaluate(() => {
    const gl = document.querySelector("canvas").getContext("webgl"),
      info = gl.getExtension("WEBGL_debug_renderer_info");
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown";
  });
  const cdp = await p.context().newCDPSession(p);
  const heap = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    return (await cdp.send("Runtime.getHeapUsage")).usedSize;
  };
  const geometry = () =>
    p.locator("canvas").evaluate((c) => JSON.parse(c.dataset.geometry)[0]);
  data.first = await geometry();
  const all = [];
  for (let i = 0; i < 3; i++) {
    await p.locator('#strip [data-go="' + i + '"]').tap();
    for (let s = 1; s <= 5; s++) {
      await p.locator('button[data-star="' + s + '"]').tap();
      all.push({ ...(await geometry()), star: s });
    }
  }
  data.detail = all;
  data.heapBefore = await heap();
  const samples = [];
  for (let i = 0; i < 30; i++) {
    await p.locator('#strip [data-go="' + (i % 3) + '"]').tap();
    samples.push((await geometry()).ms);
  }
  data.repeatMs = stats(samples);
  data.heapAfter = await heap();
  const f = await frames(p, 120);
  data.review800 = { ...stats(f), over50: f.filter((t) => t > 50).length };
  await p.goto(file("dist/probe/index.html"));
  data.probeReady = await p.evaluate(() => performance.now());
  await p.tap("#six");
  data.six = await p.innerText("#status");
  await frames(p, 12);
  const six = await frames(p, 180);
  data.six600 = { ...stats(six), over50: six.filter((t) => t > 50).length };
  await p.screenshot({ path: "test-results/probe.png" });
  console.log(JSON.stringify(data));
  writeFileSync("test-results/bench.json", JSON.stringify(data, null, 2));
} finally {
  await b.close();
}
