// Exercises the shipped Web Audio graph and touchscreen. State is isolated to
// each new Chrome context. No changes to the machine's speaker settings.
import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = "test-results/v11";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
const errors = [],
  results = {};
const remote = process.argv[2];
async function page(exhibit = false, reduce = false) {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    offline: !remote,
    viewport: { width: 390, height: 844 },
    reducedMotion: reduce ? "reduce" : "no-preference",
  });
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  await p.addInitScript(() => {
    // Meter the actual compressor output without changing the signal path.
    const decode = AudioContext.prototype.decodeAudioData;
    window.durations = [];
    AudioContext.prototype.decodeAudioData = function (
      buffer,
      success,
      failure,
    ) {
      return decode.call(
        this,
        buffer,
        (b) => {
          window.durations.push(b.duration);
          success(b);
        },
        failure,
      );
    };
    const create = AudioContext.prototype.createDynamicsCompressor;
    AudioContext.prototype.createDynamicsCompressor = function () {
      const compressor = create.call(this),
        meter = this.createAnalyser();
      meter.fftSize = 2048;
      compressor.connect(meter);
      window.level = () => {
        const data = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(data);
        return Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length);
      };
      return compressor;
    };
  });
  await p.goto(
    remote
      ? new URL(exhibit ? "gallery/" : "./", remote).href
      : pathToFileURL(
          resolve(exhibit ? "dist/gallery/index.html" : "game/index.html"),
        ).href,
  );
  const button = (id) => p.locator('[data-do="' + id + '"]').last();
  const tap = (id) => button(id).tap();
  const snap = async (name, ms = 100) => {
    await p.waitForTimeout(ms);
    await p.screenshot({ path: out + "/" + name + ".png" });
    assert.deepEqual(errors, []);
  };
  return { p, button, tap, snap };
}
// Host pages can insert ordinary siblings around the game after startup.
// Even an empty sibling used to claim an implicit grid row on Android.
async function checkViewport(p, combat = false) {
  const bounds = await p.evaluate((combat) => {
    const box = (selector) =>
      document.querySelector(selector).getBoundingClientRect();
    const root = box(combat ? "#arena" : "body > main");
    const view = window.visualViewport;
    return {
      width: view?.width ?? innerWidth,
      height: view?.height ?? innerHeight,
      x: root.left,
      y: root.top,
      right: root.right,
      bottom: root.bottom,
      panel: combat ? root.bottom : box("#controls").bottom,
    };
  }, combat);
  const { width, height, x, y, right, bottom, panel } = bounds;
  assert(
    Math.max(
      Math.abs(x),
      Math.abs(y),
      Math.abs(width - right),
      Math.abs(height - bottom),
      Math.abs(height - panel),
    ) <= 1,
    JSON.stringify(bounds),
  );
}
try {
  const { p, button, tap, snap } = await page();
  await button("startIntro").waitFor();
  await p.setViewportSize({ width: 381, height: 705 });
  await checkViewport(p);
  await p.evaluate(() => document.body.append(document.createElement("div")));
  await checkViewport(p);
  await snap("android-intro");
  await p.evaluate(() => document.body.prepend(document.createElement("div")));
  for (const [width, height] of [
    [381, 772],
    [705, 381],
    [381, 705],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await checkViewport(p);
  }
  await tap("startIntro");
  await snap("warning", 1680);
  await snap("accident", 1090);
  await snap("eggs", 1920);
  await button("hatch").waitFor();
  await checkViewport(p);
  await p.waitForFunction(
    () => window.durations.length === 6 && window.level() > 0.002,
  );
  results.music = await p.evaluate(() => window.level());
  await tap("mute");
  await p.waitForTimeout(260);
  results.muted = await p.evaluate(() => window.level());
  assert(results.muted < 0.0001);
  await tap("mute");
  await tap("settings");
  assert.match(await p.locator("article").innerText(), /V2\.0/);
  const range = p.locator("[data-level=score]");
  await range.press("Home");
  await range.press("ArrowRight");
  await range.press("End");
  await range.press("ArrowLeft");
  assert.equal(await range.inputValue(), "99");
  await snap("mixer");
  await tap("close");
  // Record uploads after the pod and egg are already on screen. At a cold
  // reveal the silhouette and its full-colour model must use one buffer pair.
  await p.evaluate(() => {
    const gl = document.querySelector("#world").getContext("webgl");
    const upload = gl.bufferData.bind(gl);
    window.meshUploads = [];
    gl.bufferData = (...args) => {
      window.meshUploads.push({
        target: args[0] === gl.ARRAY_BUFFER ? "vertices" : "indices",
        page: document.querySelector("main").classList[0],
        frame: document.timeline.currentTime,
      });
      return upload(...args);
    };
    const uniform = gl.uniform1i.bind(gl);
    gl.uniform1i = (location, value) => {
      if (value && window.firstSilhouette == null)
        window.firstSilhouette = document.timeline.currentTime;
      return uniform(location, value);
    };
  });
  await tap("hatch");
  await snap("charge", 478);
  await checkViewport(p);
  await snap("cracks", 1240);
  await snap("broken", 853);
  await button("next").waitFor();
  await checkViewport(p);
  await p.locator("#hint b").waitFor();
  const { uploads, first } = await p.evaluate(() => ({
    uploads: window.meshUploads,
    first: window.firstSilhouette,
  }));
  assert.deepEqual(
    uploads.map((u) => u.target),
    ["vertices", "indices"],
  );
  assert(uploads.every((u) => u.page === "shell" && u.frame < first));
  await tap("journal");
  await snap("journal");
  assert.match(await p.locator(".story").innerText(), /翻盖鳄/);
  await tap("close");
  await tap("settings");
  await tap("rewatch");
  await tap("skipIntro");
  await tap("close");
  await button("next").waitFor();
  await p.reload();
  await button("next").waitFor();
  await tap("settings");
  assert.equal(await range.inputValue(), "99");
  await tap("close");
  for (let i = 0; i < 2; i++) {
    await tap("next");
    await tap("hatch");
    await tap("skip");
  }
  await tap("next");
  await tap("teams");
  await tap("storeTeam:0");
  await p.locator(".saved img").first().waitFor();
  await tap("close");
  await tap("repairs");
  await snap("repairs");
  await tap("close");
  await p.evaluate(() => document.body.append(document.createElement("div")));
  await p.setViewportSize({ width: 320, height: 568 });
  await checkViewport(p);
  await snap("small");
  const rect = await button("map").boundingBox();
  assert(
    rect.y + rect.height <= 568,
    "main action off screen " + JSON.stringify(rect),
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await tap("map");
  await tap("battle");
  const mute = p.locator('#matchTop [data-ui="mute"]');
  assert.equal(await p.locator("[data-a^=toggle]").count(), 0);
  await tap("launch");
  await checkViewport(p, true);
  await mute.tap();
  await p.waitForTimeout(300);
  assert((await p.evaluate(() => window.level())) < 0.0001);
  await snap("fight");
  await p.locator('[data-ui="pause"]').tap();
  await p.locator('#sheet [data-ui="mute"]').tap();
  await p.locator('[data-ui="resume"]').first().tap();
  await p.waitForFunction(() => window.level() > 0.001);
  results.battle = await p.evaluate(() => window.level());
  await mute.tap();
  await p.reload();
  await p.locator("header .quiet").waitFor();
  await tap("mute");
  await tap("teams");
  assert.equal(await p.locator(".saved img").count(), 3);
  await p.close();
  const g = await page(true);
  await g.tap("teams");
  await g.tap("storeTeam:1");
  await g.p.locator(".saved img").first().waitFor();
  await g.tap("close");
  await g.tap("album");
  await g.tap("look:cat-cloud");
  await g.tap("rank:5");
  await g.tap("roster");
  await g.tap("swap:croc-phone");
  await g.tap("back");
  await g.tap("filter:five");
  assert.equal(await g.p.locator(".tile").count(), 1);
  await g.tap("filter:boss");
  await g.tap("look:midnight");
  await g.tap("journal");
  await g.snap("legend");
  assert((await g.p.locator(".story").innerText()).length > 130);
  await g.tap("close");
  await g.tap("back");
  await g.tap("close");
  assert.equal(
    await g.p.locator('.portrait[data-do="look:cat-cloud"]').count(),
    1,
  );
  await g.tap("teams");
  await g.snap("presets");
  await g.tap("loadTeam:1");
  await g.p.locator('.portrait[data-do="look:croc-phone"]').waitFor();
  await g.tap("repairs");
  assert.equal(await g.p.locator(".repair.fixed").count(), 4);
  assert.equal(await g.p.locator(".medals .earned").count(), 4);
  await g.snap("restored");
  await g.tap("close");
  await g.tap("map");
  await g.tap("area:midnight");
  await g.snap("boss", 1600);
  await g.tap("battle");
  await g.tap("launch");
  await g.p.waitForFunction(() => window.durations.length >= 7);
  await g.p.locator("[data-ui=pause]").tap();
  await g.p.locator("[data-ui=exit]").tap();
  await g.tap("back");
  await checkViewport(g.p);
  await g.tap("area:wild");
  await g.tap("battle");
  await g.tap("launch");
  await g.p.waitForFunction(() => window.durations.length === 8);
  results.seconds = await g.p.evaluate(() =>
    window.durations.sort((a, b) => a - b),
  );
  assert.deepEqual(
    results.seconds.map(Math.round),
    [4, 8, 9, 12, 16, 28, 30, 32],
  );
  assert.equal(await g.p.evaluate(() => localStorage.length), 0);
  await g.p.close();
  const reduced = await page(false, true);
  await reduced.tap("hatch");
  await reduced.button("next").waitFor();
  assert.equal(await reduced.button("skip").count(), 0);
  await reduced.p.close();
  assert.deepEqual(errors, []);
  writeFileSync(out + "/ui.json", JSON.stringify(results, null, 2));
  console.log(
    "V2.0 audio, intro, hatch, journal, teams, battle controls, gallery and reduced motion passed",
    results,
  );
} finally {
  await browser.close();
}
