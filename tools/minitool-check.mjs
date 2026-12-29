// Offline regression checks only. No Xiaohongshu account, device or network.
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { unzipSync } from "fflate";
import { cards } from "../dist/content.mjs";

const files = unzipSync(readFileSync("dist/WhatTheHatch-minitool.zip"));
assert(Object.keys(files).length <= 200);
for (const [name, data] of Object.entries(files)) {
  assert.match(name, /^(index\.html|[\w/-]+\.(css|js|mp3|webp|svg))$/);
  assert(readFileSync("dist/mini/" + name).equals(data), name);
}
const entry = pathToFileURL(resolve("dist/mini/index.html")).href;
const output = "test-results/minitool";
mkdirSync(output, { recursive: true });
const errors = [];
const { rewardAbility } = JSON.parse(
  readFileSync("tools/minitool-publish.json", "utf8"),
);
assert(!Buffer.from(files["app.js"]).includes("setCloseRetentionEnabled"));

async function checkSupport(browser, options) {
  for (const buildVersion of [9532999, 9533000]) {
    const page = await browser.newPage({
      ...options,
      viewport: { width: 390, height: 844 },
    });
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.addInitScript((buildVersion) => {
        const saves = new Map();
        window.calls = 0;
        window.xhs = {
          launchOptions: { miniToolEnv: { buildVersion } },
          miniTool: {
            getWindowInfo: async () => ({
              windowHeight: innerHeight,
              safeArea: { top: 56, bottom: innerHeight - 24 },
            }),
            getStorage: async ({ key }) => ({ data: saves.get(key) ?? "" }),
            setStorage: async ({ key, data }) => {
              saves.set(key, data);
              return { errMsg: "setStorage:ok" };
            },
            rewardAuthor: async () => {
              window.calls++;
              if (window.calls === 1)
                return new Promise((done) => (window.dismiss = done));
              if (window.calls === 2) throw { errMsg: "rewardAuthor:cancel" };
              throw Error("offline");
            },
          },
        };
      }, buildVersion);
      const tap = (id) =>
        page
          .locator("[data-do=" + id + "]")
          .last()
          .tap();
      const reward = page.locator("[data-do=reward]");
      const calls = () => page.evaluate(() => window.calls);
      await page.goto(entry);
      await tap("skipIntro");
      await tap("settings");
      await page.locator("#nickname").waitFor();
      assert.equal(await calls(), 0);
      if (buildVersion < 9533000 || !rewardAbility.rewardEnabled) {
        assert.equal(await reward.count(), 0);
        continue;
      }
      await reward.waitFor();
      await page.locator(".support-lab img").evaluate((img) => img.decode());
      await page.screenshot({ path: output + "/support.png", scale: "css" });
      await page.locator("#nickname").fill("咖啡研究员");
      await tap("reward");
      await reward.evaluate((b) => b.click());
      await tap("reduce");
      assert(await reward.isDisabled());
      assert.equal(await calls(), 1);
      await page.evaluate(() => window.dismiss({ errMsg: "rewardAuthor:ok" }));
      assert(await page.locator("#notice").isHidden());
      await tap("reward");
      assert.equal(await calls(), 2);
      assert(await page.locator("#notice").isHidden());
      await page.setViewportSize({ width: 320, height: 568 });
      await reward.scrollIntoViewIfNeeded();
      assert(
        await page
          .locator("article")
          .evaluate((a) => a.scrollWidth <= a.clientWidth),
      );
      await page.screenshot({
        path: output + "/support-small.png",
        scale: "css",
      });
      await tap("reward");
      await page.locator("#notice").waitFor();
      assert(await reward.isEnabled());
      assert.equal(await page.locator("#nickname").inputValue(), "咖啡研究员");
      await tap("apply");
      await page.locator("aside").waitFor({ state: "hidden" });
      await tap("settings");
      assert.equal(await page.locator("#nickname").inputValue(), "咖啡研究员");
      await tap("close");
      assert.equal(await calls(), 3);
    } finally {
      await page.close();
    }
  }
  console.log("PASS: reward entry, version gate and settings interactions");
}
// Serve the ZIP entirely from memory at a single synthetic origin so canvas
// pixels can be read back. Check every view, including multiple stars of one pet.
async function checkThumbnails(browser) {
  const page = await browser.newPage({ offline: true });
  try {
    const expected = new Map();
    const pairs = [];
    for (const { id, gate } of cards) {
      const base = "art/thumb/" + id;
      for (let star = 1; star <= (gate ? 1 : 5); star++) {
        const name = base + (star > 1 ? "-" + star : "") + ".webp";
        expected.set("original/" + name, readFileSync("game/" + name));
        pairs.push([
          "original/" + name,
          star === 1 ? name : base + ".svg#s" + star,
        ]);
      }
    }
    await page.route("**/*", (route) => {
      const path = new URL(route.request().url()).pathname.slice(1);
      if (!path)
        return route.fulfill({
          body: "<!doctype html>",
          contentType: "text/html",
          headers: {
            "Content-Security-Policy":
              "default-src 'none'; img-src 'self' data:",
          },
        });
      const data = expected.get(path) || files[path];
      if (!data) return route.abort();
      return route.fulfill({
        body: Buffer.from(data),
        contentType: path.endsWith(".svg") ? "image/svg+xml" : "image/webp",
      });
    });
    await page.goto("https://offline.invalid/");
    await page.evaluate(async (pairs) => {
      const c = document.createElement("canvas");
      c.width = c.height = 246;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      async function pixels(src) {
        const image = new Image();
        image.src = src;
        await image.decode();
        if (image.naturalHeight !== c.height || image.naturalWidth !== c.width)
          throw Error(src);
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.drawImage(image, 0, 0);
        return new Uint32Array(
          ctx.getImageData(0, 0, c.width, c.height).data.buffer,
        );
      }
      for (const [original, view] of pairs) {
        const a = await pixels(original);
        const b = await pixels(view);
        for (let i = 0; i < a.length; i++)
          if (a[i] !== b[i]) throw Error("Pixel mismatch: " + view);
      }
    }, pairs);
    console.log("PASS: identical thumbnail pixels", pairs.length);
  } finally {
    await page.close();
  }
}
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
try {
  const options = {
    viewport: { width: 375, height: 760 },
    offline: true,
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  };
  await checkSupport(browser, options);
  await checkThumbnails(browser);
  const shell = await browser.newPage({ ...options, javaScriptEnabled: false });
  await shell.goto(entry);
  assert(await shell.getByText("孵了个啥", { exact: true }).isVisible());
  assert(await shell.getByText(/正在唤醒/).isVisible());
  await shell.close();

  const p = await browser.newPage(options);
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (/outputs zeroes|CORS access restrictions/.test(m.text()))
      errors.push(m.text());
  });
  p.on("request", (r) => {
    if (!/^(file|data):/.test(r.url())) errors.push(r.url());
  });
  p.on("requestfailed", (r) => {
    if (
      r.resourceType() !== "media" ||
      r.failure()?.errorText !== "net::ERR_ABORTED"
    )
      errors.push(r.url());
  });
  await p.addInitScript(() => {
    const saves = new Map();
    window.loops = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (!window.loops.includes(this)) window.loops.push(this);
      return play.call(this);
    };
    window.xhs = {
      launchOptions: { miniToolEnv: { buildVersion: 9620000 } },
      miniTool: {
        async getWindowInfo() {
          const button = { width: 92, height: 32, bottom: 64 };
          return {
            windowHeight: innerHeight,
            safeArea: { top: 24, bottom: innerHeight - 22 },
            menuButtons:
              innerWidth < 360
                ? { share: { ...button, bottom: 52 } }
                : { capsule: button },
          };
        },
        async getStorage({ key }) {
          return { data: saves.get(key) ?? "" };
        },
        async setStorage({ key, data }) {
          saves.set(key, data);
          return { errMsg: "setStorage:ok" };
        },
      },
    };
  });
  const tap = (id) =>
    p
      .locator('[data-do="' + id + '"]:visible')
      .last()
      .tap();
  async function snapshot(name, selector) {
    await p.waitForTimeout(260);
    const rect = await p.locator(selector).first().boundingBox();
    assert(
      rect && rect.y >= (p.viewportSize().width < 360 ? 52 : 64),
      name + " under native controls",
    );
    assert(
      rect.y + rect.height <= p.viewportSize().height - 22,
      name + " below screen",
    );
    await p.screenshot({ path: output + "/" + name + ".png", scale: "css" });
  }
  await p.goto(entry);
  await p.locator("[data-do=skipIntro]").waitFor();
  await snapshot("intro", "header button");
  await tap("skipIntro");
  await tap("settings");
  await p.locator("#nickname").waitFor();
  assert.equal(await p.locator("[data-do=reward]").count(), 0);
  await tap("close");
  await p.waitForFunction(
    () =>
      window.loops.filter((a) => a.currentTime > 0 && !a.paused).length === 2,
  );
  await tap("mute");
  assert(await p.evaluate(() => window.loops.every((a) => a.muted)));
  await tap("mute");
  assert(
    await p.evaluate(() => window.loops.every((a) => !a.muted && a.volume > 0)),
  );
  await p.setViewportSize({ width: 320, height: 568 });
  await snapshot("small", "header button");
  await p.setViewportSize({ width: 390, height: 844 });
  for (let i = 0; i < 3; i++) {
    await tap("hatch");
    if (i) await tap("skip");
    await p.locator("[data-do=next]").waitFor();
    if (!i) await snapshot("hatched", "[data-do=next]");
    await tap("next");
  }
  await tap("album");
  await p.waitForFunction(() =>
    Array.from(document.querySelectorAll(".tile img")).every(
      (img) => img.naturalWidth > 0,
    ),
  );
  await snapshot("album", "aside [data-do=close]");
  await tap("close");
  await tap("map");
  await tap("battle");
  await snapshot("squad", "[data-do=launch]");
  await tap("launch");
  await p.waitForFunction(() =>
    window.loops.some(
      (a) => a.src.endsWith("/rally.mp3") && a.currentTime > 0 && !a.paused,
    ),
  );
  await p.waitForTimeout(1500);
  await snapshot("combat", "#matchTop button");
  await p.locator("[data-ui=pause]").tap();
  await p.locator("[data-ui=resume]").tap();
  assert.equal(await p.evaluate(() => localStorage.length), 0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: ZIP bytes, static startup, mock safe areas, music, 3 eggs, album, team, battle and pause/resume",
  );
} finally {
  await browser.close();
}
