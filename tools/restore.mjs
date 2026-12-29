// Separate from the clean-start journey. Replay the *actual* saves produced by
// campaign.mjs via an isolated, in-memory implementation of the container API.
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const current = process.argv.includes("--v2");
const dir = current ? "test-results/v2/restore" : "test-results/release";
mkdirSync(dir, { recursive: true });
const chrome = process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : { channel: "chrome" };
const browser = await chromium.launch(chrome);
const errors = [];
try {
  for (const suffix of ["finale", "save"]) {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      offline: true,
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(7000);
    page.on("pageerror", (e) => errors.push(e.message));
    const slots = JSON.parse(
      readFileSync(
        (current ? "test-results/v2/" : "test-results/campaign-") +
          suffix +
          ".json",
        "utf8",
      ),
    );
    await page.addInitScript((data) => {
      window.writes = 0;
      window.xhs = {
        miniTool: {
          async getLaunchOptions() {
            return { miniToolEnv: { buildVersion: "9530000" } };
          },
          async getStorage({ key }) {
            return { data: data[key] ?? null };
          },
          async setStorage({ key, data: value }) {
            window.writes++;
            data[key] = value;
          },
        },
      };
    }, slots);
    const tap = (s) =>
      page
        .locator('[data-do="' + s + '"]')
        .last()
        .tap();
    const snap = async (name) => {
      await page.waitForTimeout(1030);
      await page.screenshot({ path: dir + "/" + name + ".png" });
    };
    await page.goto(pathToFileURL(resolve("dist/mini/index.html")).href);
    await page.locator("[data-do=replay]").waitFor();
    // Starting and leaving a saved replay must be read-only in both engines.
    const before = await page.evaluate(() => window.writes);
    await tap("replay");
    const leave = page.locator(
      current
        ? "#arena #matchTop [data-ui=exit]"
        : "#arena #matchTop [data-a=exit]",
    );
    await leave.waitFor();
    await page.waitForTimeout(900);
    if (current && suffix === "save") {
      await page.locator("[data-do=replay]").waitFor({ timeout: 105000 });
    } else await leave.tap();
    await page.locator("[data-do=replay]").waitFor();
    assert.equal(await page.evaluate(() => window.writes), before);
    assert.deepEqual(errors, []);
    if (suffix === "finale") {
      assert.match(
        await page.locator("h1").first().textContent(),
        /日光回来了/,
      );
      await snap("finale");
      await tap("recruit");
      await page.locator('.portrait[data-do="look:eclipse"]').waitFor();
      await tap("album");
      await tap("filter:boss");
      assert.equal(await page.locator(".tile:not(.unknown)").count(), 4);
      await tap("look:tide");
      await tap("roster");
      assert.equal(await page.locator(".slot:enabled").count(), 1);
      await tap("swap:eclipse");
      await tap("back");
      await tap("close");
      await page.locator('.portrait[data-do="look:tide"]').waitFor();
    } else {
      await tap("next");
      assert.equal(
        await page.locator("h1").first().innerText(),
        "全图鉴达成！",
      );
      await snap("complete");
      await tap("album");
      assert.equal(await page.locator(".tile:not(.unknown)").count(), 80);
      await tap("filter:new");
      assert.equal(await page.locator(".tile").count(), 0);
    }
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
const restricted = await chromium.launch({
  ...chrome,
  args: ["--disable-webgl"],
});
try {
  const p = await restricted.newPage();
  await p.goto(pathToFileURL(resolve("game/index.html")).href);
  await p.locator(".fallback").waitFor({ timeout: 4500 });
  assert.equal(await p.locator(".fallback img").count(), 3);
  assert.equal(await p.evaluate(() => localStorage.length), 0);
} finally {
  await restricted.close();
}
console.log(
  "Final victory, recruitment, guardian swap, full collection, no-WebGL fallback passed.",
);
