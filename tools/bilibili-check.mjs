import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { unzipSync } from "fflate";
import assert from "node:assert/strict";

const files = unzipSync(readFileSync("dist/WhatTheHatch-bilibili-toy.zip"));
const base = "https://offline.invalid/toy/whatthehatch/";
const sdk = "https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js";
const errors = [];
const out = "test-results/bilibili/";
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
async function open(mode) {
  const p = await browser.newPage({
    viewport:
      mode === "web"
        ? { width: 1280, height: 800 }
        : { width: 390, height: 844 },
    hasTouch: true,
    isMobile: mode !== "web",
  });
  p.setDefaultTimeout(13000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (route) => {
    const url = route.request().url();
    if (url === sdk) {
      if (mode === "web") return route.abort();
      return route.fulfill({
        contentType: "text/javascript",
        body: `
      window.checks=0;
      const area={top:78,bottom:98,left:0,right:0};
      window.toy={
        isSupport:async name=> name!=="onContainerChange" || ${mode === "app"},
        getContainerState:async()=>({safeArea:area}),
        onContainerChange(fn){window.insets=fn;fn({safeArea:area});return ()=>{};},
        async sharePicture({base64Data}){window.shared=base64Data.length},
        async checkInputSafety({text}){window.checks++;return {passed:text==="通过",status:text==="通过"?"ok":text==="拒绝"?"rejected":"unavailable"};}
      };`,
      });
    }
    const name = url.startsWith(base)
      ? url.slice(base.length) || "index.html"
      : "";
    if (!files[name]) {
      errors.push(url);
      return route.abort();
    }
    const mime = {
      webp: "image/webp",
      html: "text/html; charset=utf-8",
      css: "text/css",
      js: "text/javascript",
    };
    return route.fulfill({
      body: Buffer.from(files[name]),
      contentType: mime[name.split(".").pop()],
    });
  });
  await p.goto(base);
  await p.locator("[data-do=skipIntro]").waitFor();
  return p;
}
async function shot(p, name, selectors, top = 78, bottom = 98) {
  await p.screenshot({ path: out + name + ".png", scale: "css" });
  for (const selector of selectors) {
    const box = await p.locator(selector).first().boundingBox();
    assert(
      box &&
        box.height > 0 &&
        box.y >= top - 1 &&
        box.y + box.height <= p.viewportSize().height - bottom + 1,
      name + " " + selector + " " + JSON.stringify(box),
    );
  }
}
try {
  for (const mode of ["web", "getter"]) {
    const p = await open(mode);
    await shot(
      p,
      mode,
      ["header button", "[data-do=startIntro]"],
      ...(mode === "web" ? [0, 0] : []),
    );
    await p.close();
  }
  const p = await open("app");
  const tap = (id) =>
    p
      .locator('[data-do="' + id + '"]:visible')
      .last()
      .tap();
  await shot(p, "intro", ["header button", "[data-do=startIntro]"]);
  await tap("skipIntro");
  await tap("settings");
  const nickname = p.locator("#nickname");
  for (const text of ["拒绝", "异常", "通过"]) {
    await nickname.fill(text);
    await tap("apply");
    if (text !== "通过") {
      await p.locator("#notice").waitFor();
      assert(await nickname.isVisible());
    }
  }
  await p.locator("aside").waitFor({ state: "hidden" });
  assert.equal(await p.evaluate(() => window.checks), 3);
  await p.reload();
  await tap("settings");
  assert.equal(await nickname.inputValue(), "通过");
  await tap("apply");
  assert.equal(await p.evaluate(() => window.checks), 0);
  await p.setViewportSize({ width: 320, height: 568 });
  await p.evaluate(() =>
    window.insets({ safeArea: { top: 60, bottom: 72, left: 0, right: 0 } }),
  );
  await shot(p, "small", ["header button", "[data-do=hatch]"], 60, 72);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() =>
    window.insets({ safeArea: { top: 78, bottom: 98, left: 0, right: 0 } }),
  );
  for (let i = 0; i < 3; i++) {
    await tap("hatch");
    if (i) await tap("skip");
    await p.locator("[data-do=next]").waitFor();
    if (!i) {
      await p.reload();
      await p.locator("[data-do=next]").waitFor();
      await shot(p, "hatched", ["[data-do=next]"]);
      await tap("share");
      await tap("send");
      const bytes = await p.evaluate(() => window.shared);
      assert(bytes > 1000 && bytes < 2 * 1024 ** 2);
      await tap("close");
    }
    await tap("next");
  }
  await tap("album");
  assert.equal(await p.locator(".tile").count(), 80);
  await shot(p, "album", ["aside [data-do=close]"]);
  await tap("close");
  await tap("map");
  await tap("battle");
  await shot(p, "squad", ["[data-do=launch]"]);
  await p.setViewportSize({ width: 320, height: 568 });
  await p.evaluate(() =>
    window.insets({ safeArea: { top: 60, bottom: 72, left: 0, right: 0 } }),
  );
  await shot(p, "small-squad", ["[data-do=launch]"], 60, 72);
  await tap("launch");
  await p.locator("[data-ui=pause]").waitFor();
  await shot(
    p,
    "small-fight",
    ["#matchTop button", "#combat .panel", "#field"],
    60,
    72,
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() =>
    window.insets({ safeArea: { top: 78, bottom: 98, left: 0, right: 0 } }),
  );
  await shot(p, "fight", ["#matchTop button", "#combat .panel", "#field"]);
  await p.locator("[data-ui=pause]").tap();
  await p.locator("[data-ui=resume]").tap();
  assert.deepEqual(errors, []);
  console.log(
    "PASS Toy ZIP in subpath, absent/legacy/current SDK, insets, nickname checks, save/reload, 3 hatches, share stub, 80 entries, squad, battle, pause/resume",
  );
} finally {
  await browser.close();
}
