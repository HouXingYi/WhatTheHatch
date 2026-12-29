import { chromium } from "playwright-core";
import { buildSync } from "esbuild";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";

// Public API harness: no simulation cheats, no prototype assets or global game state.
const dir = resolve("test-results/combat");
mkdirSync(dir, { recursive: true });
const base = pathToFileURL(resolve("game")).href + "/";
const url = pathToFileURL(dir + "/test.html").href;
writeFileSync(
  dir + "/test.html",
  '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base href="' +
    base +
    '"><div id="host"></div><script src="' +
    pathToFileURL(dir + "/test.js").href +
    '"></script>',
);
buildSync({
  stdin: {
    contents: `
 import {createSession as createCombat,description as skillInfo} from "./src/combat/runtime.js"
 import {validRecording} from "./src/combat/input"
 import {cards} from "./src/content"
 import {opponents,squadFor} from "./src/combat/profiles"
 const team=["croc-phone","octo-umbrella","clock-panda"]
 const stars=Object.fromEntries(cards.map(card=>[card.id,1]))
 let muted=false
 const session=createCombat(document.querySelector('#host'),{
    finish(report){window.report=report;window.payments++},
    exit(){window.exits++},
    sound(id){window.sounds.push(id)},
    muted:()=>muted,
    toggleMute(){muted=!muted},
    lineup(team,positions){window.chosen={team,positions}}
 })
 Object.assign(window,{
    openBattle:(boss)=>session.open({team,stars,boss,seed:7747,first:true}),
    openSquad:()=>{
      const seed=Array.from({length:256},(_,i)=>i).find(i=>squadFor(opponents(i,false,stars))?.members);
      session.open({team,stars,seed});
      return squadFor(opponents(seed,false,stars));
    },
    preview:(id,star)=>session.preview(id,star),
    validRecording,
    replay:()=>session.replay(window.report.record),
    payments:0,exits:0,sounds:[],
    kinds:team.map(x=>skillInfo(x).kind),
    ids:cards.map(c=>c.id)
 })
 openBattle()
 `,
    resolveDir: process.cwd(),
  },
  loader: { ".css": "text", ".html": "text" },
  bundle: true,
  outfile: dir + "/test.js",
});
const b = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    offline: true,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  page.on("request", (r) => {
    if (!r.url().startsWith("file:")) errors.push(r.url());
  });
  page.setDefaultTimeout(6000);
  const a = (s) => page.locator('[data-a="' + s + '"]');
  const tap = (s) => a(s).first().tap();
  const see = async (name, ms = 240) => {
    await page.waitForTimeout(ms);
    await page.screenshot({ path: dir + "/" + name + ".png" });
    assert.deepEqual(errors, []);
  };
  await page.goto(url);
  await page.evaluate(() => {
    const host = document.querySelector("#host").shadowRoot;
    let last = 0;
    window.samples = [];
    window.inputs = [];
    const sample = (now) => {
      if (
        last &&
        host.querySelector('[data-view="fight"]') &&
        !host.querySelector("dialog[open]")
      )
        window.samples.push(now - last);
      last = now;
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    host.addEventListener("pointerdown", (e) => {
      if (e.target.closest("#cue,#actionPad")) {
        const start = e.timeStamp;
        requestAnimationFrame(() =>
          window.inputs.push(performance.now() - start),
        );
      }
    });
  });
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => openBattle("midnight"));
    const viewport = await page.locator("#screen").evaluate((screen) => {
      const meter = screen.querySelector("#bossMeter");
      return [
        screen.scrollWidth - screen.clientWidth,
        screen.scrollHeight - screen.clientHeight,
        meter.scrollWidth - meter.clientWidth,
      ];
    });
    assert.deepEqual(viewport, [0, 0, 0], "Unexpected overflow at " + width);
  }
  await page.evaluate(() => openBattle());
  await see("lobby");
  assert.equal(await page.locator('#switches,[data-a^="toggle"]').count(), 0);
  assert.match(await page.locator("#hint").innerText(), /放大招/);
  await tap("mute");
  assert.equal(await a("mute").first().getAttribute("aria-pressed"), "true");
  await tap("help");
  assert.match(
    await page.locator("#sheet").innerText(),
    /2\.4 秒，第二招 2\.3 秒/,
  );
  await tap("close");
  const squad = await page.evaluate(() => openSquad());
  assert.ok((await page.locator("#ranks").innerText()).includes(squad.title));
  await see("squad");
  await tap("foes");
  assert.ok((await page.locator("#sheet").innerText()).includes(squad.tip));
  await tap("close");
  await page.evaluate(() => openBattle());
  assert.ok(
    await page
      .locator("#slots img")
      .evaluateAll(
        (imgs) =>
          imgs.length === 3 &&
          imgs.every((x) => x.complete && x.naturalWidth > 0),
      ),
  );
  assert.equal(new Set(await page.evaluate(() => window.kinds)).size, 3);
  await tap("unit0");
  await see("changes");
  await tap("close");
  await tap("foes");
  await page.locator("#sheet .pool button").first().tap();
  await see("detail");
  await page.locator("#sheet .close").tap();
  await page.locator("#sheet .close").tap();
  const field = await page.locator("#field").boundingBox();
  const x = field.x + 0.3 * field.width,
    y = field.y + 0.62 * field.height;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 15, y + 22, { steps: 4 });
  await page.mouse.up();
  await tap("unit2");
  await page
    .locator("#sheet .pool button")
    .filter({ hasText: "食日狮王" })
    .tap();
  await tap("unit0");
  await page
    .locator("#sheet .pool button")
    .filter({ hasText: "熔冠暴君" })
    .tap();
  await page.locator("#sheet").getByText("每队最多一只神兽").waitFor();
  await page.locator("#sheet .close").tap();
  await tap("unit2");
  await page.locator("#sheet .pool button").filter({ hasText: "赖五分" }).tap();
  await tap("go");
  assert.notDeepEqual(
    (await page.evaluate(() => window.chosen)).positions[0],
    [-161, 154],
  );
  await tap("go");
  await see("pause");
  assert.equal(await page.locator('#controls,[data-a^="toggle"]').count(), 0);
  await page.locator('#sheet [data-a="mute"]').tap();
  assert.equal(await a("mute").first().getAttribute("aria-pressed"), "false");
  await tap("close");
  await page.locator("#cue").waitFor();
  assert.match(await page.locator("#liveText").innerText(), /发动/);
  await see("cue", 60);
  await page.locator("#cue").tap();
  await see("skill", 260);
  // The real-time trigger must stay frozen during a pause longer than its time limit.
  await tap("go");
  await page.waitForTimeout(3000);
  await tap("close");
  assert.ok(await page.locator("#actionPad").isVisible());
  await page.locator("#actionPad").tap();
  await see("grade");
  await page.evaluate(() => openBattle("caldera"));
  await see("caldera");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => openBattle("eclipse"));
  await see("eclipse");
  await page.evaluate(() => preview("clock-panda"));
  assert.match(await page.locator(".drill").innerText(), /2\.4 秒/);
  await tap("try1");
  assert.match(await page.locator(".drill").innerText(), /2\.3 秒/);
  await tap("try0");
  await tap("repeat");
  await see("mash");
  const pad = await page.locator("#actionPad").boundingBox();
  for (let i = 0; i < 12; i++) {
    await page.touchscreen.tap(pad.x + 20, pad.y + 20);
    await page.waitForTimeout(76);
  }
  await page.locator("#grade.rank4").waitFor();
  assert.ok(await page.evaluate(() => window.sounds.includes("mash12")));
  await see("cast");
  await tap("go");
  await page.setViewportSize({ width: 360, height: 720 });
  await page.evaluate(() => preview("octo-umbrella"));
  await tap("try1");
  await tap("repeat");
  await see("ring", 1100);
  await page.keyboard.press("Space");
  await tap("go");
  console.log(
    "Combat lobby, intro, unit inspection, pause, cast, preview on desktop and mobile passed.",
  );
  if (process.argv.includes("--all")) {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const id of await page.evaluate(() => window.ids)) {
      await page.evaluate((id) => preview(id, 5), id);
      await page.locator("#field").waitFor();
      assert.equal(
        await page
          .locator("#field")
          .evaluate((e) => e.getContext("webgl").getError()),
        0,
      );
    }
    console.log("Loaded all 80 battle models, no WebGL errors");
    for (const boss of ["caldera", "tide", "midnight", "eclipse"]) {
      await page.evaluate((id) => openBattle(id), boss);
      await tap("go");
      await page.locator("#redCast").waitFor({ timeout: 16000 });
      await see(boss + "-charge", 720);
      await page
        .locator("#redCast small")
        .filter({ hasNotText: "蓄力中" })
        .waitFor({ timeout: 12000 });
      await see(boss + "-cast", 350);
    }
  }
  if (process.argv.includes("--skills")) {
    // Take a real, timed shot with each mechanism, including every captured guardian.
    const actions = [
      "clock-panda",
      "octo-rex",
      "octo-umbrella",
      "croc-phone",
      "cloud-rex",
      "cream-rex",
      "phone-rex",
      "bolt-octo",
      "cat-octo",
      "cat-phone",
      "octo-panda",
      "cream-octo",
      "bolt-panda",
      "rex-whale",
      "caldera",
      "tide",
      "midnight",
      "eclipse",
    ];
    for (const id of actions) {
      await page.evaluate((id) => preview(id), id);
      await tap("repeat");
      const kind = await page.locator("#actionPad").getAttribute("class");
      if (kind.includes("mash")) {
        for (let i = 0; i < 12; i++) {
          await page.keyboard.press("Space");
          await page.waitForTimeout(88);
        }
      } else {
        // The perfect interval can be shorter than a locator's polling period.
        await page.waitForFunction(
          () =>
            !!document
              .querySelector("#host")
              .shadowRoot.querySelector("#actionPad.match:not([hidden])"),
          null,
          { polling: "raf" },
        );
        await page.keyboard.press("Space");
      }
      assert.ok(
        await page.evaluate((id) => window.sounds.includes(id), id),
        "Missing cast sound " + id,
      );
      await see("move-" + id, 475);
      assert.ok(await page.locator("#grade:not(.rank0)").isVisible(), id);
    }
    console.log(
      "Triggered real-time QTE and cast for all",
      actions.length,
      "mechanisms.",
    );
  }
  if (!process.argv.includes("--short")) {
    await page.evaluate(() => openBattle());
    await tap("go");
    await page.locator("#cue").tap({ timeout: 15000 });
    await page.waitForTimeout(1100);
    await page.keyboard.press("Space");
    await page.waitForFunction(() => window.payments === 1, null, {
      timeout: 110000,
    });
    const report = await page.evaluate(() => window.report);
    assert.ok(report.grades.length >= 1);
    assert.ok(report.highlight && report.highlight.length <= 35);
    assert.ok(
      await page.evaluate(() => sounds.some((id) => /^(boom|hit):/.test(id))),
    );
    assert.ok(report.won || report.tip);
    assert.equal(report.record.version, 1);
    assert.equal(
      await page.evaluate(() => validRecording(report.record)),
      true,
    );
    assert.equal(
      await page.evaluate(() => validRecording({ ...report.record, foes: [] })),
      false,
    );
    assert.equal(
      await page.evaluate(() =>
        validRecording({
          ...report.record,
          events: [{ type: "begin", tick: 9999, i: 1 }],
        }),
      ),
      false,
    );
    assert.deepEqual(
      report.record.config.team,
      (await page.evaluate(() => window.chosen)).team,
    );
    const exits = await page.evaluate(() => window.exits);
    await page.evaluate(() => replay());
    await see("replay");
    assert.ok(
      await page
        .locator("#heading")
        .filter({ hasText: "本局回放" })
        .isVisible(),
    );
    await page.waitForFunction((before) => window.exits === before + 1, exits, {
      timeout: 110000,
    });
    assert.equal(await page.evaluate(() => window.payments), 1);
    assert.deepEqual(errors, []);
    console.log(
      "One full match and replay, paid once. Seconds",
      report.seconds,
    );
  }
  const { samples, inputs } = await page.evaluate(() => ({
    samples: window.samples,
    inputs: window.inputs,
  }));
  const p95 = (arr) =>
    Math.round(
      arr.sort((a, b) => a - b)[Math.ceil(arr.length * 0.95) - 1] * 10,
    ) / 10;
  console.log({
    renderIntervals: samples.length,
    p95Ms: p95(samples),
    over50: samples.filter((t) => t > 50).length,
    inputs: inputs.length,
    pressToRafP95Ms: p95(inputs),
  });
} finally {
  await b.close();
}
