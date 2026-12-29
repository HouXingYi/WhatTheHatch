import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

// Black-box run. Observe the same prompts as the player and send real touches.
// Each execution gets a fresh, offline Chrome context. Never open the save.
const dir = resolve("test-results/journey");
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
const viewport = { width: 390, height: 844 };
const page = await browser.newPage({
  viewport,
  isMobile: true,
  hasTouch: true,
  offline: true,
});
page.setDefaultTimeout(8000);
const run = { viewport, eggs: [], battles: [], errors: [], screens: [] };
const started = Date.now();
const elapsed = () => Math.round((Date.now() - started) / 100) / 10;
const save = () =>
  writeFileSync(
    resolve(dir, "report.json"),
    JSON.stringify({ ...run, seconds: elapsed() }, null, 2),
  );
page.on("pageerror", (e) => run.errors.push(e.message));
page.on("requestfailed", (r) =>
  run.errors.push(r.url() + " " + r.failure()?.errorText),
);
page.on("request", (r) => {
  if (!r.url().startsWith("file:")) run.errors.push(r.url());
});
const control = (name) => page.locator('[data-do="' + name + '"]');
const tap = (name) => control(name).tap();
const title = () => page.locator("#controls h1").first().innerText();
const copy = () => page.locator("#controls .copy").first().innerText();
const stock = async () => {
  const label = await page.locator("header .pill").innerText();
  const [eggs, shards] = label.match(/\d+/g).map(Number);
  return { eggs, shards };
};
const shot = async (name) => {
  // Wait for the entrance animation to land in stills without changing its speed.
  if (
    name.startsWith("egg-") ||
    name.startsWith("map-") ||
    name === "guardian"
  ) {
    await page.waitForTimeout(1000);
  }
  await page.screenshot({ path: resolve(dir, name + ".png") });
  run.screens.push(name);
  save();
  assert.deepEqual(run.errors, []);
};
const team = async () =>
  page
    .locator(".squad .portrait")
    .evaluateAll((rows) => rows.map((r) => r.dataset.do.split(":")[1]));
const opening = ["croc-phone", "octo-umbrella", "clock-panda"];
const boss = "caldera";
const goal = 12;
const hatched = new Set();
const pad = page.locator("#actionPad");

async function hatch() {
  await control("hatch").waitFor();
  const before = await stock();
  const ingredients = await page.locator(".vial").allInnerTexts();
  await tap("hatch");
  // Skip only the shell animation via the game's own button.
  if (await control("skip").isVisible()) await tap("skip");
  await control("next").waitFor();
  const name = await title();
  assert.match(await copy(), /首次发现/);
  assert(!hatched.has(name), name);
  hatched.add(name);
  const after = await stock();
  assert.deepEqual(after, { ...before, eggs: before.eggs - 1 });
  const stars = (await page.locator(".rare").innerText()).length;
  assert(stars >= 1 && stars <= 5);
  run.eggs.push({ name, ingredients, stars, after, seconds: elapsed() });
  console.log("Discovered", hatched.size, name, stars, "★", after);
  if (hatched.size <= 3 || hatched.size === goal)
    await shot("egg-" + hatched.size);
  save();
  if (hatched.size < 3 || hatched.size === goal) await tap("next");
  else await tap(after.eggs ? "more" : "go");
}

// Poll on animation frames so a short perfect zone isn't missed while waiting
// for a locator to be stable. Read only visibility, labels and hit rectangles.
async function signal(stage) {
  const handle = await page.waitForFunction(
    (stage) => {
      const arena = document.querySelector("#arena");
      if (arena.hidden) return "ended";
      const ui = arena.shadowRoot;
      const cue = ui.querySelector("#buttons .available"),
        pad = ui.querySelector("#actionPad");
      if (cue && !cue.disabled) return "cue";
      if (stage === "action" && !pad.hidden) {
        if (pad.classList.contains("mash")) return "mash";
        if (pad.classList.contains("match")) return "tap";
      }
      if (stage !== "cue" && !ui.querySelector("#grade").hidden) return "grade";
      return false;
    },
    stage,
    { polling: "raf", timeout: 90000 },
  );
  const value = await handle.jsonValue();
  await handle.dispose();
  return value;
}

async function play(battle) {
  const cue = page.locator("#buttons .available");
  const deadline = Date.now() + 130000;
  while (Date.now() < deadline) {
    if ((await signal("cue")) === "ended") return;
    // A fighter can cross the rim between lighting up and receiving a tap.
    // Sample once per frame, never retry a previous touch over the result screen.
    const point = await cue.evaluateAll((nodes) => {
      const button = nodes[0];
      if (!button || button.disabled) return null;
      const r = button.getBoundingClientRect();
      return r.width > 0
        ? {
            x: r.x + r.width / 2,
            y: r.y + r.height / 2,
            text: button.innerText,
          }
        : null;
    });
    if (!point) continue;
    const { text } = point;
    await page.touchscreen.tap(point.x, point.y);
    const type = await signal("action");
    if (type === "ended") return;
    if (type === "cue") continue;
    if (type === "mash") {
      const rect = await pad.boundingBox();
      const total = Number(
        (await page.locator("#reading").innerText()).split("/")[1],
      );
      for (let i = 0; i < total + 2 && (await pad.isVisible()); i++) {
        await page.touchscreen.tap(
          rect.x + rect.width / 2,
          rect.y + rect.height / 2,
        );
        await page.waitForTimeout(72);
      }
    } else if (type === "tap") {
      // The arena accepts taps anywhere on the field, including its center.
      await page.touchscreen.tap(battle.point.x, battle.point.y);
    }
    if ((await signal("launched")) === "ended") return;
    const grade = page.locator("#grade");
    if (await grade.isVisible()) {
      const label = await grade.innerText();
      battle.actions.push({ prompt: text, grade: label });
      console.log("Skill", label.replaceAll("\n", " "));
      if (battle.actions.length === 1 && (battle.id === 1 || battle.boss))
        await shot("cast-" + battle.id);
    }
  }
  throw Error("Battle did not settle");
}

async function fight(isBoss) {
  const id = run.battles.length + 1;
  await control("battle").waitFor();
  const area = page.locator(".destinations .selected");
  assert.equal(
    await area.getAttribute("data-do"),
    "area:" + (isBoss ? boss : "wild"),
  );
  const before = await stock();
  const battle = {
    id,
    boss: isBoss,
    arena: await title(),
    before,
    actions: [],
    start: elapsed(),
  };
  run.battles.push(battle);
  if (id === 1 || isBoss) await shot("map-" + id);
  await tap("battle");
  const go = control("launch");
  await go.waitFor();
  assert.equal(await page.locator(".partners .cast-member img").count(), 3);
  battle.lineup = await page.locator(".partners .cast-name b").allInnerTexts();
  assert.deepEqual(
    battle.lineup,
    run.eggs.slice(0, 3).map(({ name }) => name),
  );
  if (id === 1 || isBoss) await shot("lobby-" + id);
  await go.tap();
  const box = await page.locator("#field").boundingBox();
  battle.point = { x: box.x + box.width * 0.5, y: box.y + box.height * 0.5 };
  await play(battle);
  await control("replay").waitFor();
  battle.result = await copy();
  battle.stats = await page.locator(".stats").innerText();
  battle.after = await stock();
  battle.won = (await title()).includes("成功");
  battle.end = elapsed();
  battle.perfect = Number(battle.stats.match(/(\d+)\s*完美/)[1]);
  console.log("Battle", id, battle.result, battle.stats, battle.after);
  await shot("report-" + id);
  if (isBoss) {
    assert.deepEqual(battle.after, before);
    if (battle.won) {
      await tap("recruit");
      return true;
    }
    await tap("next");
    await tap("map");
  } else {
    const eggs = before.eggs + (battle.won ? 2 : before.shards);
    assert.deepEqual(battle.after, {
      eggs,
      shards: battle.won ? before.shards : 1 - before.shards,
    });
    await tap(eggs ? "more" : "go");
  }
  return false;
}

async function checkLab() {
  await control("look:" + boss).waitFor();
  assert.deepEqual(await team(), [...opening.slice(0, 2), boss]);
  assert.match(await copy(), /12 种发现/);
  assert.match(await control("album").innerText(), /13\/80/);
  return { squad: await team(), stock: await stock(), label: await copy() };
}
try {
  await page.goto(pathToFileURL(resolve("game/index.html")).href);
  await tap("startIntro");
  await control("hatch").waitFor();
  assert.deepEqual(await stock(), { eggs: 3, shards: 0 });
  await shot("start");
  while (hatched.size < 3) await hatch();
  await control("battle").waitFor();
  await tap("lab");
  await control("map").waitFor();
  assert.deepEqual(await team(), opening);
  await shot("first-team");
  await tap("map");
  // Verify the gate is actually locked on the fresh team.
  await tap("area:" + boss);
  assert(await control("battle").isDisabled());
  await page.waitForTimeout(500);
  await shot("locked");
  await tap("area:wild");
  while (hatched.size < goal) {
    assert(run.battles.length < 24, "Not enough discoveries");
    await fight(false);
    while (hatched.size < goal && (await stock()).eggs > 0) await hatch();
  }
  await control("map").waitFor();
  await shot("unlocked");
  await tap("map");
  for (let attempt = 1; attempt <= 12; attempt++) {
    if (await fight(true)) break;
    assert(attempt < 12, "Guardian was not defeated");
  }
  run.recruited = await checkLab();
  await shot("recruited");
  await page.reload();
  run.restored = await checkLab();
  assert.deepEqual(run.restored, run.recruited);
  await shot("restored");
  await tap("album");
  await tap("filter:boss");
  await page.locator('.tiles [data-do="look:' + boss + '"]').waitFor();
  assert.equal(await page.locator(".tiles .tile:not(.unknown)").count(), 1);
  await shot("album");
  await page.locator('.tiles [data-do="look:' + boss + '"]').tap();
  await control("roster").waitFor();
  assert(await control("roster").isDisabled());
  await shot("guardian");
  await tap("back");
  await tap("close");
  await checkLab();
  assert.deepEqual(run.errors, []);
  assert(
    run.battles.some((b) => b.perfect > 0),
    "No successful perfect timing",
  );
  run.passed = true;
  console.log("Recruited and restored", run.restored, elapsed(), "seconds");
} catch (error) {
  run.failure = String(error);
  await page.screenshot({ path: resolve(dir, "error.png") }).catch(() => {});
  console.error(run.errors);
  throw error;
} finally {
  save();
  await browser.close();
}
