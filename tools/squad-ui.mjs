// Exercise the actual two release packages, isolated in new offline contexts.
// Run after the release build so gallery and browser use the same assets.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const dir = "test-results/squad2";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
const errors = [];
async function testPage(gallery, width, height) {
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
    isMobile: true,
    offline: true,
  });
  p.setDefaultTimeout(10000);
  p.on("pageerror", (err) => errors.push(err.message));
  await p.goto(
    pathToFileURL(
      resolve(gallery ? "dist/gallery/index.html" : "game/index.html"),
    ).href,
  );
  const button = (name) => p.locator(`[data-do="${name}"]:visible`).first();
  const tap = (name) => button(name).tap();
  const game = (name) =>
    p.locator(`#arena [data-ui="${name}"]:visible`).first();
  const shot = async (name) => {
    await p.waitForTimeout(160);
    await p.screenshot({ path: dir + "/" + name + ".png" });
    assert.deepEqual(errors, []);
  };
  const lineup = (side) =>
    p
      .locator("." + side + " .cast-member")
      .evaluateAll((items) =>
        items.map((item) => item.dataset.do.split(":")[1]),
      );
  const inspect = async (name) => {
    const issues = await p.evaluate(() => {
      const bad = [];
      for (const item of document.querySelectorAll(
        "main.squad header button, .embark button, .cast-member, .bench-tools button, .team-jobs button, .candidate, .profile-title button, .profile-actions button, .compare-team button",
      )) {
        const { width, height, top, bottom, left, right } =
          item.getBoundingClientRect();
        if (!width) continue;
        if (
          width < 43.8 ||
          height < 43.8 ||
          item.scrollWidth - item.clientWidth > 2 ||
          left < -1 ||
          right > innerWidth + 1
        )
          bad.push([item.dataset.do, width, height, left, right]);
        if (
          item.matches(".cast-member,.embark button") &&
          (top < 0 || bottom > innerHeight + 1)
        )
          bad.push(["offscreen", item.dataset.do, top, bottom]);
      }
      const panel = document.querySelector("#controls");
      if (panel.scrollWidth > panel.clientWidth + 2)
        bad.push(["wide", panel.scrollWidth, panel.clientWidth]);
      return bad;
    });
    assert.deepEqual(issues, [], name + " " + JSON.stringify(issues));
    await shot(name);
  };
  return { p, button, tap, game, shot, inspect, lineup };
}
async function fresh() {
  const { p, button, tap, game, inspect, shot, lineup } = await testPage(
    false,
    381,
    705,
  );
  await tap("skipIntro");
  for (let egg = 0; egg < 3; egg++) {
    await tap("hatch");
    await tap("skip");
    await button("next").waitFor();
    if (egg === 0) {
      await shot("fresh-hatch");
      const name = await p.locator("main h1").innerText();
      await tap("preview");
      await game("repeat").tap();
      await game("exit").tap();
      await tap("look:croc-phone");
      await tap("journal");
      await tap("close");
      await inspect("fresh-file");
      await tap("preview");
      await game("exit").tap();
      await tap("back");
      await p.locator("main.reveal").waitFor();
      assert.equal(await p.locator("main h1").innerText(), name);
      await p.reload();
      await button("next").waitFor();
      assert.equal(await p.locator("main h1").innerText(), name);
    }
    await tap(egg === 2 ? "go" : "next");
  }
  await tap("battle");
  await button("launch").waitFor();
  await inspect("fresh-team");
  assert.equal(await p.locator(".field-guide").count(), 1);
  const opponents = await lineup("rivals");
  assert.equal(opponents.length, 3);
  await tap("scout:" + opponents[0]);
  assert.equal(await button("roster").count(), 0);
  assert.equal(await button("like").count(), 0);
  assert(!(await p.locator(".profile-title").innerText()).includes("×"));
  await tap("preview");
  await game("repeat").waitFor();
  assert.equal(await game("next").count(), 0);
  await game("exit").tap();
  await tap("back");
  await button("launch").waitFor();
  assert.deepEqual(await lineup("rivals"), opponents);
  await tap("launch");
  await game("pause").tap();
  await game("exit").tap();
  await button("launch").waitFor();
  assert.deepEqual(await lineup("rivals"), opponents);
  // Model the save after the first win. This isolated browser context has
  // never seen a fourth creature, so there can be just one replacement.
  await p.evaluate(() => {
    const prefix = "whatthehatch.release.v1.";
    const state = [0, 1]
      .map((i) => JSON.parse(localStorage.getItem(prefix + i)))
      .sort((a, b) => b.seq - a.seq)[0];
    Object.assign(state, { fights: 1, victories: 1, eggs: 2 });
    localStorage.setItem(prefix + (state.seq % 2), JSON.stringify(state));
  });
  await p.reload();
  await tap("mix");
  await tap("hatch");
  await tap("skip");
  await tap("roster");
  await tap("swap:croc-phone");
  await button("roster").waitFor({ state: "detached" });
  await tap("next");
  await tap("map");
  await tap("battle");
  assert.equal(await p.locator(".candidate").count(), 1);
  await tap("job:控场");
  await inspect("empty-filter");
  assert.equal(await p.locator(".candidate").count(), 0);
  await p.locator(".team-bench .empty button").tap();
  assert.equal(await p.locator(".candidate").count(), 1);
  assert(!(await lineup("partners")).includes("croc-phone"));
  await p.close();
}
async function unlocked() {
  const { p, tap, button, game, inspect, lineup, shot } = await testPage(
    true,
    390,
    844,
  );
  await tap("map");
  await tap("area:wild");
  await tap("battle");
  const before = await lineup("partners"),
    opponents = await lineup("rivals");
  assert.equal(before.length, 3);
  await tap("shuffle");
  await button("undoTeam").waitFor();
  assert.equal(new Set(await lineup("partners")).size, 3);
  assert.deepEqual(await lineup("rivals"), opponents);
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [381, 705],
    [390, 844],
    [412, 915],
    [768, 1024],
    [1280, 720],
    [705, 381],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await inspect("squad-" + width + "-" + height);
  }
  await tap("undoTeam");
  await button("undoTeam").waitFor({ state: "detached" });
  assert.deepEqual(await lineup("partners"), before);
  for (const cancel of [true, false]) {
    await tap("look:" + before[1]);
    await tap("findReserve");
    await inspect("seek-partner");
    assert.equal(
      await p.locator(".cast-member.finding").getAttribute("data-do"),
      "look:" + before[1],
    );
    if (cancel) {
      await tap("cancelFind");
      assert.deepEqual(await lineup("partners"), before);
    } else {
      await tap("job:辅助");
      await tap("look:cat-cloud");
      await tap("roster");
      assert(await button("swap:" + before[1]).isVisible());
      await tap("swap:" + before[1]);
      await button("undoTeam").waitFor();
      assert.equal((await lineup("partners"))[1], "cat-cloud");
      await tap("undoTeam");
      await button("undoTeam").waitFor({ state: "detached" });
      assert.deepEqual(await lineup("partners"), before);
    }
  }
  for (const role of ["辅助", "控场", "斗士", "刺客", "坦克", "推手"]) {
    await tap("job:" + role);
    const jobs = await p.locator(".candidate .job").allTextContents();
    assert(jobs.length && jobs.every((s) => s === role), role);
  }
  await tap("job:all");
  assert.equal(await p.locator(".candidate").count(), 77);
  const candidate = "cat-cloud";
  await button("look:" + candidate).evaluate((x) =>
    x.scrollIntoView({ block: "center" }),
  );
  const scroll = () => p.locator(".team-bench").evaluate((x) => x.scrollTop);
  const oldScroll = await scroll();
  assert(oldScroll > 0);
  await tap("look:" + candidate);
  await inspect("candidate");
  await tap("preview");
  await game("next").tap();
  await game("exit").tap();
  await tap("back");
  assert(Math.abs((await scroll()) - oldScroll) <= 2);
  await tap("look:" + candidate);
  await tap("roster");
  await tap("compare:" + before[2]);
  await inspect("candidate-compare");
  assert.equal(await p.locator(".compare-deltas > div").count(), 4);
  await tap("swap:" + before[2]);
  await button("undoTeam").waitFor();
  assert.deepEqual(await lineup("partners"), [before[0], before[1], candidate]);
  assert.deepEqual(await lineup("rivals"), opponents);
  await tap("undoTeam");
  await button("undoTeam").waitFor({ state: "detached" });
  assert.deepEqual(await lineup("partners"), before);
  await tap("look:eclipse");
  await tap("roster");
  await tap("swap:" + before[0]);
  await button("launch").waitFor();
  await tap("look:midnight");
  await tap("roster");
  assert.equal(await p.locator(".slot:enabled").count(), 1);
  await tap("swap:eclipse");
  await button("launch").waitFor();
  assert.equal((await lineup("partners"))[0], "midnight");
  await tap("back");
  await tap("area:midnight");
  await tap("battle");
  await inspect("guardian");
  assert.deepEqual(await lineup("rivals"), ["midnight"]);
  await tap("scout:midnight");
  await shot("guardian-detail");
  assert.equal(await button("roster").count(), 0);
  const chiefHP = Number(await p.locator("[data-stat=hp] b").innerText());
  await tap("back");
  await tap("look:midnight");
  const homeHP = Number(await p.locator("[data-stat=hp] b").innerText());
  assert(chiefHP > homeHP);
  await tap("back");
  await tap("back");
  assert(await p.locator('[data-do="area:midnight"].selected').isVisible());
  await p.close();
}
try {
  await fresh();
  await unlocked();
  assert.deepEqual(errors, []);
  console.log(
    "Fresh hatch, skill preview, scouting, all six roles, swap, undo, chief rule and 8 viewport layouts passed.",
  );
} finally {
  await browser.close();
}
