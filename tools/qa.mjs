import { chromium } from "playwright-core";
import { readFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const path = (dir) => pathToFileURL(resolve(dir, "index.html")).href;
const launch = process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : { channel: "chrome" };
const b = await chromium.launch(launch);
const errors = [];
mkdirSync("test-results", { recursive: true });
async function page(w, h, browser = b) {
  const p = await browser.newPage({
    viewport: { width: w, height: h },
    hasTouch: true,
    isMobile: w < 800,
    offline: true,
  });
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  await p.goto(path("review"));
  return p;
}
async function fits(p) {
  const issues = await p.evaluate(() => {
    const small = [
      ...document.querySelectorAll("button:not(:disabled)"),
    ].filter(
      (b) => b.offsetWidth && (b.offsetWidth < 44 || b.offsetHeight < 44),
    );
    return [
      document.documentElement.scrollWidth > innerWidth,
      ...small.map((b) => b.innerText),
    ];
  });
  assert.deepEqual(issues, [false]);
}
try {
  const p = await page(390, 844),
    tap = (s) => p.locator(s).tap(),
    mode = (m) => tap('button[data-mode="' + m + '"]');
  await fits(p);
  assert.equal(await p.innerText("h1"), "赖五分");
  for (let j = 0; j < 3; j++) {
    await tap('#strip [data-go="' + j + '"]');
    const stills = new Set();
    for (let s = 1; s <= 5; s++) {
      await tap('button[data-star="' + s + '"]');
      const m = JSON.parse(await p.getAttribute("canvas", "data-geometry"))[0];
      assert(m.triangles > 10000 && m.bytes < 1300000);
      stills.add(await p.innerText("#skin"));
    }
    assert.equal(stills.size, 5);
    for (const face of ["正面", "侧面", "背面", "复位"])
      await p.getByRole("button", { name: face, exact: true }).tap();
    await tap("#interact");
    await p.waitForTimeout(390);
    await p.screenshot({
      path: "test-results/motion-" + j + ".png",
      fullPage: true,
    });
    await tap("#original");
    await tap("#close");
  }
  await tap("#rotate");
  await tap("#pause");
  assert.equal(await p.innerText("#pause"), "继续");
  await tap("#pause");
  await tap("#rotate");
  await p.fill("#memo", "收伞的动作");
  await tap('[data-vote="2"]');
  await tap("#undo");
  assert.equal(await p.inputValue("#memo"), "收伞的动作");
  await tap('[data-vote="1"]');
  await mode(2);
  await fits(p);
  assert.equal(await p.innerText("h1"), "孵了个啥？");
  await tap("#show");
  assert.equal(await p.innerText("h1"), "翻盖鳄");
  await tap("#compare");
  assert.equal(await p.innerText("h1"), "翻盖鳄");
  await mode(2);
  await tap("#directory");
  assert.equal(await p.locator(".gallery button").count(), 76);
  await p.selectOption("#material", { label: "章鱼" });
  assert.equal(await p.locator(".gallery button").count(), 13);
  await tap('.gallery [data-go="7"]');
  assert.equal(await p.inputValue("#memo"), "");
  await p.fill("#memo", "二维记录");
  await tap('[data-vote="3"]');
  await tap("#directory");
  await p.selectOption("#score", "3");
  assert.equal(await p.locator(".gallery button").count(), 1);
  await tap("#close");
  await mode(1);
  await tap("#show");
  assert.match(await p.innerText("#bio"), /12 种/);
  await tap("#prev");
  await tap("#show");
  assert.match(await p.innerText("#bio"), /61 种/);
  await tap('[data-vote="1"]');
  await p.reload();
  assert.match(await p.innerText("#progress"), /1 \/ 3/);
  await tap("#record");
  assert.match(await p.innerText("#title"), /3 \/ 83/);
  const down = p.waitForEvent("download");
  await tap("#export");
  const backup = await down;
  const file = await backup.path();
  const raw = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(raw.records["model/octo-umbrella"].vote, 1);
  assert.equal(raw.records["concept/octo-umbrella"].note, "二维记录");
  const q = await page(320, 568);
  await fits(q);
  await q.tap("#record");
  await q.setInputFiles("#load", file);
  await q.waitForSelector("dialog", { state: "hidden" });
  assert.match(await q.innerText("#progress"), /1 \/ 3/);
  await q.tap('button[data-mode="2"]');
  await fits(q);
  await q.tap("#directory");
  await fits(q);
  await q.tap("#close");
  await q.close();
  const desktop = await page(1330, 830);
  await fits(desktop);
  await desktop.screenshot({ path: "test-results/review.png" });
  await desktop.keyboard.press("ArrowRight");
  assert.equal(await desktop.innerText("h1"), "翻盖鳄");
  await desktop.keyboard.press("1");
  await desktop.keyboard.press("Control+z");
  assert.match(await desktop.innerText("#progress"), /0 \/ 3/);
  for (const m of [2, 1]) {
    await desktop.tap('button[data-mode="' + m + '"]');
    const names = new Set();
    for (let i = 0; i < (m === 2 ? 76 : 4); i++) {
      await desktop.keyboard.press("Space");
      names.add(await desktop.innerText("h1"));
      await desktop.locator("#drawing img").evaluate((img) => img.decode());
      await desktop.keyboard.press("ArrowRight");
    }
    assert.equal(names.size, m === 2 ? 76 : 4);
  }
  await desktop.close();
  await p.goto(path("dist/probe"));
  await p.tap("#six");
  assert.match(await p.innerText("#status"), /12 次/);
  await p.tap("#sound");
  assert.match(await p.innerText("#sound"), /running/);
  assert.match(await p.innerText("#store"), /未验证/);
  await p.close();
  const noGL = await chromium.launch({ ...launch, args: ["--disable-webgl"] });
  try {
    const fallback = await page(360, 720, noGL);
    assert(await fallback.isDisabled('button[data-mode="3"]'));
    await fallback.tap("#show");
    assert.equal(await fallback.innerText("h1"), "翻盖鳄");
  } finally {
    await noGL.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS · offline touch, 15 looks, 80 reveals, navigation, filters, separate ratings, JSON, audio, no WebGL",
  );
} finally {
  await b.close();
}
