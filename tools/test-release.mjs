import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const dir = "test-results/release";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
const errors = [],
  stats = {};
const url = pathToFileURL(resolve("game/index.html")).href;
const mini = pathToFileURL(resolve("dist/mini/index.html")).href;
const file = (name) => dir + "/" + name + ".png";
try {
  const testPage = async (width = 390, height = 844) => {
    const p = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      offline: true,
      viewport: { width, height },
    });
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e);
    });
    p.on("request", (r) => {
      if (!r.url().startsWith("file:") && !r.url().startsWith("data:"))
        errors.push(r.url());
    });
    p.on("requestfailed", (r) => errors.push(r.url()));
    p.setDefaultTimeout(5200);
    return p;
  };
  const p = await testPage();
  const button = (s, page = p) => page.locator('[data-do="' + s + '"]');
  const tap = async (s) => button(s).last().tap();
  const battle = (s) =>
    p
      .locator('[data-ui="' + s + '"]:visible')
      .first()
      .tap();
  const snap = async (name, delay = 200) => {
    await p.waitForTimeout(delay);
    assert.deepEqual(errors, []);
    await p.screenshot({ path: file(name) });
  };
  const text = (sel) => p.locator(sel).first().innerText();
  const info = () => text("main header .pill");
  await p.goto(url);
  await button("startIntro").waitFor();
  await snap("intro");
  await tap("skipIntro");
  await button("hatch").waitFor();
  stats.startup = await p.evaluate(() => performance.now());
  await snap("mix");
  await tap("hatch");
  await button("next").waitFor();
  stats.reveal = await p.evaluate(() => performance.now());
  await snap("egg", 980);
  assert.match(await info(), /2 蛋/);
  await p.reload();
  await button("next").waitFor();
  assert.match(await text("h1"), /翻盖鳄/);
  await tap("touch");
  await p.waitForTimeout(1050);
  await tap("share");
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    tap("download"),
  ]);
  await download.saveAs(file("card"));
  await tap("close");
  await tap("next");
  await tap("pickA");
  await tap("chooseA:croc");
  await tap("pickB");
  await snap("picker");
  await tap("chooseB:phone");
  assert(await button("hatch").isDisabled());
  await tap("pickA");
  await tap("chooseA:octo");
  await tap("pickB");
  await tap("chooseB:umbrella");
  for (const name of ["八腕晴雨伞", "赖五分"]) {
    await tap("hatch");
    await tap("skip");
    assert.equal(await text("h1"), name);
    await tap("next");
  }
  assert.match(await info(), /0 蛋/);
  await snap("lab");
  await tap("settings");
  await p.fill("#nickname", "橘子 <糖>");
  for (const k of ["score", "ambient", "sfx", "voices"])
    await tap("volume:" + k);
  await tap("reduce");
  await tap("apply");
  await p.reload();
  await tap("settings");
  assert.equal(await p.locator("#nickname").inputValue(), "橘子 <糖>");
  assert.equal(await p.locator(".toggles .selected").count(), 0);
  await tap("close");
  await tap("album");
  await snap("book");
  assert.equal(await p.locator(".tile").count(), 80);
  assert(
    await p
      .locator(".tile")
      .first()
      .evaluate(
        (t) => t.offsetHeight > 100 && t.scrollHeight <= t.clientHeight + 1,
      ),
  );
  await tap("filter:new");
  assert.equal(await p.locator(".tile").count(), 77);
  await tap("filter:croc");
  assert.equal(await p.locator(".tile").count(), 13);
  await tap("look:croc-phone");
  await tap("like");
  await tap("spin");
  await tap("show");
  await tap("skill");
  await snap("detail");
  await tap("preview");
  await snap("try");
  await battle("exit");
  await tap("back");
  await tap("filter:star");
  assert.equal(await p.locator(".tile").count(), 1);
  await tap("filter:boss");
  await tap("guide:eclipse");
  assert(await button("battle").isDisabled());
  await tap("area:wild");
  await snap("map");
  await tap("battle");
  await snap("lobby");
  await tap("launch");
  await p.waitForTimeout(2050);
  await snap("fight");
  await battle("pause");
  await p.locator("dialog[open]").waitFor();
  await battle("resume");
  await button("replay").waitFor({ timeout: 160000 });
  await snap("pay");
  const paid = await info();
  console.log("ordinary battle", paid, await text("h1"));
  assert.match(paid, /2 蛋.*0\/2|0 蛋.*1\/2/);
  await p.reload();
  await tap("replay");
  await p.waitForTimeout(2200);
  await snap("replay");
  await battle("exit");
  assert.equal(await info(), paid);
  await tap("next");
  assert.equal(await info(), paid);
  await p.setViewportSize({ width: 1366, height: 825 });
  await snap("desktop");
  await tap("mix");
  await snap("wide-mix");
  await p.setViewportSize({ width: 320, height: 568 });
  await snap("small");
  await tap("back");
  await snap("small-lab");
  await p.close();
  // Only the host contract is simulated. No real share or account operation.
  for (const version of [0, 9460000, 9530000]) {
    const host = await testPage(375, 760);
    await host.addInitScript((version) => {
      const store = new Map();
      window.xhs = {
        launchOptions: { miniToolEnv: { buildVersion: version } },
        miniTool: {
          async getStorage({ key }) {
            return { data: store.get(key) ?? null };
          },
          async setStorage({ key, data }) {
            if (store.size === 0 && !window.retried) {
              window.retried = true;
              throw Error("disk");
            }
            store.set(key, data);
          },
          async share({ type, image_resource }) {
            window.card =
              type === "image" &&
              image_resource.startsWith("data:image/png;base64,");
          },
        },
      };
    }, version);
    await host.goto(mini);
    const press = (s) => button(s, host).tap();
    if (!version) {
      await button("reload", host).waitFor();
      assert.equal(await button("hatch", host).count(), 0);
    } else {
      await press("skipIntro");
      await press("hatch");
      await press("retry");
      await press("skip");
      assert.match(await host.locator(".pill").textContent(), /2 蛋/);
      await press("share");
      if (version === 9530000) {
        await press("send");
        assert(await host.evaluate(() => window.card));
      } else assert.equal(await button("send", host).count(), 0);
      assert.equal(await host.evaluate(() => localStorage.length), 0);
    }
    await host.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Browser offline, touch, save, battle, replay and mock MiniTool contracts passed",
    stats,
  );
  writeFileSync(dir + "/run.json", JSON.stringify(stats));
} finally {
  await browser.close();
}
