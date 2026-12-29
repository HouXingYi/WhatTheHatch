// Exercise the *built* exhibition in real Chrome. No state overrides or launch cheats.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import { cards } from "../dist/content.mjs";
const out = process.argv.includes("--quick")
  ? "test-results/v2/quick"
  : "test-results/v2/preview";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
const errors = [],
  results = [];
const url = pathToFileURL(resolve("dist/gallery/index.html")).href;
async function test(sizes, entries) {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: sizes[0],
    offline: true,
  });
  page.setDefaultTimeout(13000);
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on("requestfailed", (r) => errors.push(r.url()));
  const action = (key) =>
    page
      .locator('[data-do="' + key + '"]')
      .last()
      .tap();
  const select = (key) => page.locator('.trial button[data-ui="' + key + '"]');
  const aim = page.locator(".burst-panel");
  const snap = (index, phase) =>
    page.screenshot({
      path: out + "/" + index + "-" + phase + ".jpg",
      quality: 82,
    });
  try {
    await page.goto(url);
    await action("album");
    await action("look:" + entries[0].id);
    await action("preview");
    for (const [i, c] of entries.entries()) {
      if (i) await select("next").tap();
      await aim.waitFor({ state: "visible" });
      assert.equal(await aim.getAttribute("data-animal"), c.id);
      assert.equal(await page.locator(".trialTitle b").innerText(), c.name);
      await page.waitForTimeout(350);
      await snap(c.slot, "intro");
      await aim.waitFor({ state: "hidden" });
      await page.waitForTimeout(570);
      await snap(c.slot, "action");
      await page.locator(".trialFact").filter({ hasText: "这一次" }).waitFor();
      const info = await page.locator(".trial").evaluate((e) => {
        const b = e.querySelector(".trialActions").getBoundingClientRect();
        return {
          label: e.querySelector(".trialFact").textContent,
          top: e.scrollHeight - e.clientHeight,
          bottom: b.bottom,
          room: innerHeight - b.bottom,
        };
      });
      assert(
        info.room >= -1 && info.top <= 2,
        JSON.stringify({ card: c.id, info }),
      );
      assert.deepEqual(errors, []);
      results.push({ slot: c.slot, ...info });
      console.log("preview", c.slot, c.name, info.label);
      if ((i + 1) % 5 === 0)
        await page.setViewportSize(
          sizes[Math.floor((i + 1) / 5) % sizes.length],
        );
    }
    await select("repeat").tap();
    await aim.waitFor({ state: "visible" });
    await select("exit").tap();
    assert(await page.locator("main.detail").isVisible());
    assert.equal(await page.evaluate(() => localStorage.length), 0);
  } catch (e) {
    await page
      .screenshot({ path: out + "/failure-" + entries[0].slot + ".png" })
      .catch(() => {});
    throw e;
  } finally {
    await page.close();
  }
}
const sizes = [
  [390, 844],
  [320, 568],
  [1366, 768],
  [667, 375],
].map(([width, height]) => ({ width, height }));
try {
  const runs = process.argv.includes("--quick")
    ? cards.filter((c) => c.slot % 10 === 1 || c.gate).map((c) => [c])
    : [0, 20, 40, 60].map((i) => cards.slice(i, i + 20));
  // Run pairs with independent audio and WebGL contexts.
  for (let i = 0; i < runs.length; i += 2) {
    const group = await Promise.allSettled(
      runs.slice(i, i + 2).map((r, j) =>
        test(
          sizes.map((_, k) => sizes[(i + j + k) % sizes.length]),
          r,
        ),
      ),
    );
    for (const result of group)
      if (result.status === "rejected") throw result.reason;
  }
  assert.equal(new Set(results.map((c) => c.slot)).size, runs.flat().length);
  console.log(results.length, "preview interactions passed");
} finally {
  writeFileSync(
    out +
      (process.argv.includes("--quick")
        ? "/quick-results.json"
        : "/results.json"),
    JSON.stringify({ results, errors }, null, 2),
  );
  await browser.close();
}
