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
      "export * from './src/combat/engine'; export * from './src/combat/timing'; export * from './src/combat/profiles'; export * from './src/combat/input'",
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
    step,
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
            : 2600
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
      events.push({ type: "fire", tick: w.tick, i: p.i, g: r });
      if (cast(w, p, null, powers[r])) {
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
  return { ...scoreboard(w), tries, perfect };
}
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
      const result = run(...args);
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
const basic = forms.filter((c) => !c.gate).map((c) => c.handle);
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
const party = ["croc-phone", "octo-umbrella", "clock-panda"].map(formById);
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
for (const { seed, team } of test.slice(0, 5))
  for (const boss of [null, ...chiefs]) {
    const foes = boss ? [boss] : opponents(seed),
      events = [];
    const { tries, perfect, ...expected } = run(
      team,
      seed,
      policies.skilled,
      foes,
      ported,
      events,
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
console.log("Tick replay parity", checked);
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
