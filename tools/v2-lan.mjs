// Use a real HTTP origin for both bundles and a disposable Chrome profile.
// Run while "npm run play" is listening. Pass a local IP as argv[2] if needed.
import { chromium } from "playwright-core";
import { readFileSync, mkdirSync } from "node:fs";
import { isIPv4 } from "node:net";
import assert from "node:assert/strict";
import { assetsFor } from "./assets.mjs";
import { cards } from "../dist/content.mjs";
const host = process.argv[2] || "127.0.0.1";
assert(isIPv4(host));
const base = "http://" + host + ":8765/";
for (const [url, root] of [
  [base, "game/"],
  [base + "gallery/", "dist/gallery/"],
]) {
  const list = ["app.js", ...assetsFor(cards)];
  for (let i = 0; i < list.length; i += 8)
    await Promise.all(
      list.slice(i, i + 8).map(async (name) => {
        const res = await fetch(url + name);
        assert.equal(res.status, 200);
        assert.equal(res.headers.get("cache-control"), "no-store");
        assert(
          readFileSync(root + name).equals(
            Buffer.from(await res.arrayBuffer()),
          ),
          name,
        );
      }),
    );
  console.log(url, list.length, "assets verified");
}
assert.equal((await fetch(base + "README.md")).status, 404);
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" }),
  args: ["--no-proxy-server"],
});
const path = "test-results/v2/lan/";
mkdirSync(path, { recursive: true });
try {
  const p = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 381, height: 705 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  p.setDefaultTimeout(9000);
  const tap = (key) =>
    p
      .locator('[data-do="' + key + '"]:visible')
      .first()
      .tap();
  const after = () => p.evaluate(() => JSON.stringify(localStorage));
  await p.goto(base);
  await tap("skipIntro");
  await p.locator('[data-do="hatch"]').waitFor();
  const before = await after();
  await p.goto(base + "gallery/");
  await tap("map");
  await tap("area:eclipse");
  await tap("battle");
  await tap("scout:eclipse");
  assert.match(await p.locator(".chief-watch").innerText(), /稳住/);
  await tap("back");
  const snaps = new Set();
  for (let i = 0; i < 3 && !snaps.has("brace"); i++) {
    if (i) await p.locator('#sheet [data-ui="restart"]').tap();
    else await tap("launch");
    const end = Date.now() + 70000;
    while (Date.now() < end) {
      const status = await p.evaluate(() => {
        const arena = document.querySelector("#arena");
        if (arena.hidden) return "over";
        const root = arena.shadowRoot;
        const meter = root.querySelector(".chief-meter");
        const grade = root.querySelector("#grade");
        if (
          !meter.hidden &&
          !grade.hidden &&
          grade.getBoundingClientRect().bottom >
            meter.getBoundingClientRect().top - 3
        )
          throw Error("Grade overlaps boss health bar");
        if (meter.classList.contains("braced")) return "brace";
        const pad = root.querySelector("#actionPad");
        if (!pad.hidden)
          return pad.classList.contains("mash")
            ? "mash"
            : pad.classList.contains("match")
              ? "hit"
              : "wait";
        const b = root.querySelector("#buttons .available");
        if (!b) return "wait";
        const r = b.getBoundingClientRect();
        return [r.x + r.width / 2, r.y + r.height / 2];
      });
      if (status === "over") break;
      if (status === "brace") {
        await p.screenshot({ path: path + "brace.png" });
        snaps.add("brace");
        break;
      }
      if (Array.isArray(status)) await p.touchscreen.tap(...status);
      else if (status === "mash" || status === "hit")
        await p.touchscreen.tap(190, 272);
      await p.waitForTimeout(status === "mash" ? 74 : 35);
    }
    if (await p.locator("#arena").isVisible())
      await p.locator('#matchTop [data-ui="pause"]').tap();
    else {
      await tap("regroup");
      await tap("launch");
      await p.locator('#matchTop [data-ui="pause"]').tap();
    }
  }
  assert(snaps.has("brace"));
  await p.locator('#sheet [data-ui="exit"]').tap();
  assert.equal(await after(), before);
  assert.deepEqual(errors, []);
  console.log(
    "LAN Chrome intro, scout, live boss hold response, pause and storage isolation passed",
  );
} finally {
  await browser.close();
}
