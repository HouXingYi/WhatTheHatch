import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";

const runs = Number(process.argv[2] || 30),
  dir = "test-results/gallery";
const url = pathToFileURL(resolve("dist/gallery/index.html")).href;
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    offline: true,
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  const session = await page.context().newCDPSession(page);
  const history = [];
  const measure = async (i) => {
    await session.send("HeapProfiler.collectGarbage");
    const { usedSize, embedderHeapUsedSize } = await session.send(
      "Runtime.getHeapUsage",
    );
    const { nodes, jsEventListeners } = await session.send(
      "Memory.getDOMCounters",
    );
    history.push({
      i,
      usedSize,
      embedderHeapUsedSize,
      nodes,
      jsEventListeners,
    });
  };
  const tap = (key) =>
    page
      .locator('[data-do="' + key + '"]')
      .last()
      .tap();
  const game = (key) =>
    page
      .locator('[data-ui="' + key + '"]:visible')
      .first()
      .tap();
  const snap = async (name, ms = 1000) => {
    await page.waitForTimeout(ms);
    await page.screenshot({ path: dir + "/" + name + ".png" });
    assert.deepEqual(errors, []);
  };
  await page.goto(url);
  await tap("album");
  assert.equal(await page.locator(".tile img").count(), 80);
  await snap("album", 480);
  await tap("look:cat-cloud");
  await tap("rank:5");
  await snap("cat-cloud");
  assert.equal(await page.locator(".samples .selected").innerText(), "5★");
  await tap("back");
  for (const id of ["caldera", "tide", "midnight", "eclipse"]) {
    await tap("look:" + id);
    await snap(id, 1920);
    await tap("skill");
    await snap(id + "-skill", 1080);
    await tap("back");
    await tap("close");
    await tap("map");
    await tap("area:" + id);
    await snap(id + "-map", 1850);
    await tap("battle");
    await tap("launch");
    await snap(id + "-field", 1780);
    await game("pause");
    await game("exit");
    await tap("back");
    await tap("lab");
    await tap("album");
  }
  await tap("close");
  await tap("settings");
  await tap("reduce");
  await tap("apply");
  await measure(0);
  for (let i = 1; i <= runs; i++) {
    await tap("mix");
    await tap("random");
    await tap("hatch");
    await tap("next");
    await tap("album");
    await page
      .locator(".tile")
      .nth(i % 76)
      .tap();
    await tap("skill");
    await tap("preview");
    await game("exit");
    await tap("back");
    await tap("close");
    await tap("map");
    await tap("battle");
    await tap("launch");
    await page.waitForTimeout(1020);
    await game("pause");
    await game("restart");
    await game("pause");
    await game("exit");
    await tap("back");
    await tap("lab");
    assert.deepEqual(errors, []);
    if (i % 5 === 0 || i === runs) {
      await measure(i);
      console.log(history.at(-1));
    }
  }
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  assert(history.at(-1).jsEventListeners < history[0].jsEventListeners + 100);
  assert(history.at(-1).usedSize < history[0].usedSize + 16 * 1024 * 1024);
  writeFileSync(dir + "/memory.json", JSON.stringify(history, null, 2));
  console.log(
    "All four guardian scenes and " +
      runs +
      " lifecycle rounds, temporary gallery state only.",
  );
} finally {
  await browser.close();
}
