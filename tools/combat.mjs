// Original V19 combat is used only as a numerical oracle, never in the game bundle.
import { buildSync } from "esbuild";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
mkdirSync("test-results", { recursive: true });
buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents:
      "export * from './src/combat/engine'; export * from './src/combat/timing'; export * from './src/combat/profiles'; export * from './src/combat/input'; export * from './src/combat/highlights'",
  },
  bundle: true,
  format: "esm",
  outfile: "test-results/combat.mjs",
});
const ported = await import("../test-results/combat.mjs");
const original = {
  ...require("../prototype/first-boss/fight.js"),
  ...require("../prototype/first-boss/chance.js"),
  ...require("../prototype/first-boss/ranks.js"),
};
const {
  kindOf,
  profiles,
  species,
  forms,
  roleOf,
  formById,
  opponents,
  squads,
  squadFor,
  advice,
  tiers,
  rankFor,
} = ported;
const policies = {
  scrape: [1],
  hit: [2],
  strong: [3],
  perfect: [4],
  mixed: [2, 3, 2, 3, 3, 2],
  one: [2, 4, 2, 2, 4, 2],
  skilled: [3, 4, 3, 4, 3, 3],
  clumsy: [0, 1, 2, 1, 2, 1],
};
const scoreboard = (w) => ({
  won: w.win === 0,
  time: w.tick,
  actors: w.pets.map((p) => [
    p.hp,
    p.x,
    p.y,
    p.energy,
    p.ko,
    p.damage,
    p.reason,
  ]),
});
function run(team, seed, policy, foes, engine = ported, events = []) {
  const {
    world,
    startPos,
    step: simulate,
    schedule,
    offer,
    available,
    cast,
    engage,
    pulse,
    afterOffer,
    timing,
    tiers,
    rankFor,
    powers,
    BATTLE,
  } = engine;
  const w = world(1, team, foes, startPos(), seed, foes.length === 1 ? 1 : 0),
    round = schedule();
  const highlights = team.every((form) => form >= 100)
    ? ported.createHighlights(w)
    : null;
  if (highlights) w.effect = highlights.observe;
  const step = (state) => {
    simulate(state);
    highlights?.afterStep();
  };
  let streak = 0;
  let tries = 0,
    perfect = 0;
  while (!w.done) {
    const v = offer(w, round);
    if (!v) {
      step(w);
      continue;
    }
    const p = v.p;
    for (let i = 0; i < 5 && !w.done; i++) step(w);
    if (!available(w, p)) continue;
    const lv = p.uses,
      g = policy[(tries + seed) % policy.length],
      kind = kindOf(p.form);
    const raw = Math.sin(seed * 12.98 + p.id * 7.56 + lv * 49.31) * 43758.545;
    const { target, limit } = timing(kind, lv, raw - Math.floor(raw));
    const cut = tiers[lv][kind],
      ms =
        kind === "mash"
          ? g === 4
            ? 2260
            : limit
          : g
            ? target +
              ((cut[g - 1] + (cut[g] || 0)) / 2) *
                (kind === "ring" && seed % 2 ? -1 : 1)
            : limit;
    const frames = Math.ceil(ms * 0.012);
    const taps = kind === "mash" && g ? cut[g - 1] : 0;
    events.push({ type: "begin", tick: w.tick, i: p.i });
    engage(w, p);
    for (let i = 0; i < frames && !p.dead && !w.done; i++) {
      if (
        taps &&
        Math.floor(((i + 1) * taps) / frames) > Math.floor((i * taps) / frames)
      ) {
        events.push({ type: "pulse", tick: w.tick, i: p.i });
        pulse(w, p);
      }
      if (p.id === 6 && p.control.targets[0]?.dead) break;
      step(w);
    }
    if (!p.dead && !w.done) {
      const r = taps ? rankFor("mash", p.control.n, lv) : g;
      streak = r === 4 ? streak + 1 : 0;
      const event = {
        type: "fire",
        tick: w.tick,
        i: p.i,
        g: r,
        kind,
        level: lv,
        streak,
        detail: String(ms),
        power: powers[r],
      };
      events.push(event);
      if (cast(w, p, null, powers[r])) {
        highlights?.fired(event);
        tries++;
        perfect += +(r === 4);
        afterOffer(w, round, p, true);
        round.next = w.t + 2.55;
      }
    }
    step(w);
  }
  assert(
    w.pets.every(
      (p) =>
        Number.isFinite(p.hp + p.x + p.y) &&
        (p.boss || p.uses <= 2) &&
        p.energy <= 100 &&
        (!p.dead || p.reason),
    ),
  );
  if (highlights) {
    const { highlight, tip } = highlights.report(
      events.filter((e) => e.type === "fire"),
    );
    assert(highlight.length > 0 && highlight.length <= 35, highlight);
    if (w.win === 0) assert.equal(tip, undefined);
    else assert(tip && tip.length <= 40, tip);
  }
  return { ...scoreboard(w), tries, perfect };
}
const party = ["croc-phone", "octo-umbrella", "clock-panda"].map(formById);
const basic = forms.filter((c) => !c.gate).map((c) => c.handle);
const ids = [6, 0, 5, 12, 3, 13, 14, 15, 16, 17, 11, 1];
let z = 481;
function draw() {
  const set = ids.slice();
  return Array.from(
    { length: 3 },
    () => set.splice((z = (z * 16807) % 2147483647) % set.length, 1)[0],
  );
}
const cases = Array.from({ length: +process.argv[2] || 80 }, (_, j) => [
  draw(),
  931 + j * 23,
  draw(),
]);

if (process.argv.includes("--compare")) {
  // Paired runs use exactly the same team, battle seed and input grade
  // policy. Shuffle the encounter seeds so they are not correlated with the
  // simple arithmetic sequence used for the historical parity cases.
  const paired = cases.map(() => {
    const pool = basic.slice();
    const team = Array.from(
      { length: 3 },
      () => pool.splice((z = (z * 16807) % 2147483647) % pool.length, 1)[0],
    );
    const seed = (z = (Math.imul(z, 1664525) + 1013904223) >>> 0);
    return { team, seed };
  });
  for (const [version, drawTeam, engine] of [
    ["V1.0", ported.randomOpponents, { ...ported, timing: original.timing }],
    ["V1.1", opponents, ported],
  ]) {
    let random = 0,
      starter = 0;
    for (const { team, seed } of paired) {
      const foes = drawTeam(seed);
      random += Number(run(team, seed, policies.mixed, foes, engine).won);
      starter += Number(run(party, seed, policies.mixed, foes, engine).won);
    }
    console.log("Paired 3v3", version, {
      samples: paired.length,
      random,
      starter,
    });
  }
  process.exit(0);
}

// Model fixed-rate presses with the first tap one interval after activation.
// Perfect still takes 12/14 taps, but the second attempt requires more speed.
function fixedRate(engine, rate) {
  return [0, 1].map((level) => {
    const { limit } = engine.timing("mash", level, 0);
    const taps = Math.floor((limit * rate) / 1000);
    return engine.rankFor("mash", taps, level);
  });
}
for (const [rate, expected] of [
  [3, [2, 2]],
  [4.7, [3, 3]],
  [5, [4, 3]],
  [5.5, [4, 3]],
  [6, [4, 3]],
  [6.1, [4, 4]],
]) {
  assert.deepEqual(fixedRate(ported, rate), expected);
  console.log(
    "Taps per second",
    rate,
    "V19",
    fixedRate(original, rate),
    "V1.1",
    expected,
  );
}

const first = ["cloud-rex", "cream-octo", "bolt-cat"].map(formById);
const seen = new Set();
for (let seed = 0; seed < 2048; seed++) {
  assert.deepEqual(opponents(seed, true), first);
  const lineup = opponents(seed);
  assert.deepEqual(opponents(seed), lineup);
  assert.equal(new Set(lineup.map(roleOf)).size, 3);
  assert.equal(lineup.filter((id) => species(id).gate).length, 0);
  assert(lineup.filter((id) => [2, 9, 10].includes(roleOf(id))).length <= 1);
  const squad = squadFor(lineup);
  if (squad?.members) {
    assert.deepEqual(squad.members, lineup);
    seen.add(squad.title);
  }
}
assert.equal(seen.size, squads.length);
const stars = {};
for (const count of [0, 1, 2, 3, 4]) {
  if (count) stars[forms.filter((c) => c.gate)[count - 1].id] = 5;
  let themes = 0;
  for (let seed = 0; seed < 4096; seed++) {
    const lineup = opponents(seed, false, stars);
    if (squadFor(lineup)?.members) themes++;
    assert.deepEqual(opponents(seed, true, stars), first);
    const previous = opponents(seed);
    if (squadFor(previous)?.title === "双前排" && !squadFor(lineup)?.members)
      assert.deepEqual(lineup, previous);
  }
  assert(Math.abs(themes / 4096 - (0.15 + 0.03 * count)) < 0.005);
}

// Keep reports tied to actual engine outcomes. Exercise contrasting cases of
// the same skill without waiting for a random match to reproduce the setup.
function fixture(team = ["octo-rex", "octo-umbrella", "clock-panda"]) {
  const w = ported.world(
    1,
    team.map(formById),
    first,
    ported.startPos(),
    552,
    0,
  );
  const moments = ported.createHighlights(w);
  w.effect = moments.observe;
  for (const pet of w.pets) {
    pet.ready = 0;
    pet.cd = Infinity;
    pet.bot = Infinity;
  }
  const advance = (n) => {
    for (let i = 0; i < n && !w.done; i++) {
      ported.step(w);
      moments.afterStep();
    }
  };
  return { w, moments, advance };
}
for (const energy of [78, 100]) {
  const { w, moments } = fixture([
    "clock-octo",
    "octo-umbrella",
    "clock-panda",
  ]);
  const [charger, support] = w.pets;
  support.energy = energy;
  assert(ported.cast(w, charger, null, 1.5));
  assert.equal(support.energy, 100);
  assert(ported.cast(w, support));
  assert.equal(
    moments.current()?.label,
    energy === 78 ? "充能接力" : undefined,
  );
}
for (const danger of [false, true]) {
  const { w, moments, advance } = fixture();
  const [ally, support] = w.pets;
  Object.assign(ally, { x: w.r - 30, y: 0, vx: danger ? 220 : -220 });
  assert(ported.cast(w, support));
  assert.equal(moments.current(), undefined);
  advance(14);
  assert.equal(moments.current()?.label, danger ? "极限救援" : undefined);
}
for (const charging of [false, true]) {
  const { w, moments } = fixture();
  if (charging) w.pets[3].charge = { until: 1.3 };
  assert(ported.cast(w, w.pets[0]));
  assert.equal(moments.current()?.label, charging ? "蓄力打断" : undefined);
}
{
  const { w, moments, advance } = fixture();
  const [, , hero, a, b] = w.pets;
  assert(ported.cast(w, hero, null, 1.5));
  advance(40);
  // Place both victims in the blast radius just as the delayed hit lands.
  Object.assign(hero, { x: 165, y: 0 });
  for (const p of [a, b])
    Object.assign(p, {
      x: 280,
      y: p === a ? 55 : -55,
      hp: 48,
      vx: 0,
      vy: 0,
      dx: 0,
      dy: 0,
    });
  advance(12);
  assert.equal(hero.kills.filter((p) => p.reason === "edge").length, 2);
  assert.equal(moments.current().label, "双击飞");
  assert.match(moments.report([]).highlight, /2 只对手/);
  assert.match(moments.report([{ g: 0, kind: "quick", i: 0 }]).tip, /变绿/);
  assert.match(moments.report([{ g: 0, kind: "ring", i: 0 }]).tip, /金圈/);
}
console.log("Battle highlights, advice and themed squads passed.");

for (const kind of ["mash", "quick", "ring"])
  for (const level of [0, 1])
    for (const step of tiers[level][kind])
      for (const delta of [-1, 0, 1])
        assert.equal(
          rankFor(kind, step + delta, level),
          original.rankFor(kind, step + delta, level),
        );
const levels = ["clumsy", "hit", "strong", "perfect"];
const wins = (outcomes) =>
  Math.round((1000 * outcomes.filter((x) => x.won).length) / outcomes.length) /
  10;
for (const boss of [false, true])
  for (const level of levels) {
    const results = cases.map(([team, seed, foes]) => {
      const args = [team, seed, policies[level], boss ? [18] : foes];
      // Supply the historical press timing to both simulations. Input windows
      // changed, but the V19 rules must still produce identical outcomes.
      const result = run(...args, { ...ported, timing: original.timing });
      assert.deepEqual(result, run(...args, original));
      return result;
    });
    console.log(
      "V19 baseline matched",
      boss ? "chief" : "3v3",
      level,
      results.length,
      wins(results),
    );
  }
const chiefs = forms.filter((c) => c.gate).map((c) => c.handle);
assert.equal(basic.length, 76);
assert.equal(chiefs.length, 4);
assert.equal(Object.keys(profiles).length, forms.length);
for (const { id, handle } of forms) {
  assert.equal(formById(id), handle);
  assert(kindOf(handle) && advice[roleOf(handle)] && species(handle).move);
  const team = [handle, ...basic.filter((i) => i !== handle).slice(0, 2)];
  for (const foe of chiefs) run(team, handle, policies.mixed, [foe]);
}
assert.equal(new Set(party.map(kindOf)).size, 3);
const test = Array.from({ length: cases.length }, (_, i) => {
  const pool = basic.slice();
  const team = Array.from(
    { length: 3 },
    () => pool.splice((z = (z * 16807) % 2147483647) % pool.length, 1)[0],
  );
  return { team, seed: 931 + 23 * i };
});
for (const boss of [null, ...chiefs]) {
  const samples = Object.fromEntries(
    ["clumsy", "hit", "mixed", "strong", "perfect"].map((level) => {
      const results = test.map(({ team, seed }) =>
        run(team, seed, policies[level], boss ? [boss] : opponents(seed)),
      );
      return [level, wins(results)];
    }),
  );
  console.log("release", boss ? species(boss).id : "3v3", samples);
  assert(samples.perfect > samples.clumsy);
}
console.log(
  "Suggested vs random",
  wins(
    test.map(({ seed }) => run(party, seed, policies.mixed, opponents(seed))),
  ),
);
console.log(
  "First 3v3",
  Object.fromEntries(
    [...levels, "mixed"].map((level) => [
      level,
      wins(
        test.map(({ seed }) =>
          run(party, seed, policies[level], opponents(seed, true)),
        ),
      ),
    ]),
  ),
);
// Reapply input at its exact tick with 30/60/120 Hz render schedules.
let checked = 0;
for (const engine of [ported, { ...ported, timing: original.timing }])
  for (const { seed, team } of test.slice(0, 5))
    for (const boss of [null, ...chiefs]) {
      const foes = boss ? [boss] : opponents(seed),
        events = [];
      const { tries, perfect, ...expected } = run(
        team,
        seed,
        policies.skilled,
        foes,
        engine,
        events,
      );
      const ids = (lineup) => lineup.map((id) => species(id).id);
      assert(
        ported.validRecording({
          version: 1,
          config: {
            seed,
            team: ids(team),
            stars: {},
            boss: boss ? species(boss).id : undefined,
          },
          foes: ids(foes),
          events,
        }),
      );
      for (const hz of [30, 60, 120]) {
        const w = ported.world(
          1,
          team,
          foes,
          ported.startPos(),
          seed,
          boss ? 1 : 0,
        );
        let frame = 0,
          i = 0;
        while (!w.done) {
          const tick = Math.floor((++frame * 60) / hz);
          while (!w.done && w.tick < tick) {
            while (events[i] && events[i].tick === w.tick)
              ported.applyInput(w, events[i++]);
            ported.step(w);
          }
        }
        assert.equal(i, events.length);
        assert.deepEqual(scoreboard(w), expected);
        checked++;
      }
    }
console.log("Tick replay parity, current and legacy timing", checked);
for (let index = 1; index < chiefs.length; index++) {
  const guarded = test.map(({ seed, team }) => ({
    seed,
    team: [chiefs[index - 1], team[1], team[2]],
  }));
  const samples = Object.fromEntries(
    ["hit", "mixed", "strong", "perfect"].map((level) => [
      level,
      wins(
        guarded.map(({ seed, team }) =>
          run(team, seed, policies[level], [chiefs[index]]),
        ),
      ),
    ]),
  );
  console.log("Previous chief in squad", species(chiefs[index]).id, samples);
}
