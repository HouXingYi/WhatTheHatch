// Reproducible progression audit. node tools/campaign.mjs [rounds | --quick]
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { buildSync } from "esbuild";

const quick = process.argv[2] === "--quick";
const rounds = quick ? 1 : Number(process.argv[2] ?? 3);
assert(
  Number.isSafeInteger(rounds) && rounds >= 1,
  "Expected a positive number of rounds or --quick",
);
mkdirSync("test-results", { recursive: true });
buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      "export * as rules from './src/release/progress'",
      "export * as catalog from './src/release/catalog'",
      "export * from './src/combat/engine'",
      "export * from './src/combat/input'",
      "export * from './src/combat/timing'",
      "export * from './src/combat/profiles'",
      "export {createDirector} from './src/combat/director'",
    ].join("\n"),
  },
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: "test-results/campaign-runtime.mjs",
});
const {
  rules,
  catalog,
  world,
  startPos,
  step,
  DT,
  BATTLE,
  offer,
  available,
  schedule,
  afterOffer,
  applyInput,
  validRecording,
  kindOf,
  timing,
  tiers,
  powers,
  rankFor,
  formById,
  opponents,
  species,
  forms,
  createDirector,
} = await import("../test-results/campaign-runtime.mjs");
const { gates, discoveries, isBoss, suggestions, parts, key } = catalog;
const order = [...new Set(suggestions)];
assert.equal(order.length, 76);
assert.deepEqual(
  gates.map((g) => g.count),
  [12, 27, 42, 61],
);
for (const id of order) assert.equal(key(...parts(id)), id);

// Separate streams keep egg rolls and the nth opponent independent of menu choices.
function rng(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const policies = {
  novice: { delay: 0.85, grades: [0, 1, 2, 1, 2, 1] },
  casual: { delay: 0.65, grades: [2, 1, 3, 2, 4, 2, 1, 2, 0, 3] },
  mixed: { delay: 0.52, grades: [2, 3, 2, 3, 3, 2] },
  skilled: { delay: 0.31, grades: [3, 4, 3, 4, 3, 3] },
};
// Only sound effects query this lookup. Images and published names play no role.
const sounds = Object.fromEntries(forms.map((f) => [f.handle, []]));
function battlefield({ team, positions, seed, boss }, foes, effect) {
  return world(
    1,
    team.map(formById),
    foes.map(formById),
    positions,
    seed,
    boss ? 1 : 0,
    effect,
  );
}
function result(w, record) {
  return {
    won: w.win === 0,
    draw: w.win === 2,
    seconds: w.t,
    knockouts: w.pets.slice(3).filter((p) => p.reason === "hp").length,
    ringOuts: w.pets.slice(3).filter((p) => p.reason === "edge").length,
    grades: record.events.filter((e) => e.type === "fire").map((e) => e.g),
    record,
  };
}
function replay(report) {
  const { record } = report,
    { config, foes, events } = record;
  const w = battlefield(config, foes);
  let i = 0;
  while (!w.done) {
    while (events[i]?.tick === w.tick) assert(applyInput(w, events[i++]));
    step(w);
  }
  assert.equal(i, events.length);
  assert.deepEqual(result(w, record), report);
}

function battle(s, boss, seed, policy) {
  const config = {
    seed,
    first: s.fights === 0,
    team: [...s.team],
    positions: s.positions ?? startPos(),
    stars: Object.fromEntries(
      Object.entries(s.book).map(([id, e]) => [id, e.star]),
    ),
    ...(boss ? { boss } : {}),
  };
  const foes = boss
    ? [boss]
    : opponents(seed, config.first, config.stars).map((id) => species(id).id);
  const events = [],
    round = schedule();
  // Run just the camera timeline. No rendering, network, audio or browser timers.
  const director = createDirector({
    root: { getElementById: () => ({ getContext: () => null }) },
    sound() {},
    catalog: sounds,
    options: { slow: true },
  });
  const w = battlefield(config, foes, director.visual);
  let seconds = 0.63 + 1.3,
    streak = 0,
    tries = 0;
  // Integrate real time for each fixed simulation tick, including hit stop.
  function tick(speed, action = false) {
    if (!action && director.hitStop.remaining > 0) {
      seconds += Math.ceil(director.hitStop.remaining / DT) * DT;
      director.hitStop.remaining = 0;
    }
    seconds += DT / speed;
    director.advance(DT);
    step(w);
    assert(w.tick <= 1 + BATTLE.limit / DT);
  }
  while (!w.done) {
    const cue = offer(w, round);
    if (!cue) {
      tick(director.rate(w));
      continue;
    }
    const { p } = cue;
    for (
      let i = 0;
      i < Math.round((policy.delay * 0.16) / DT) && available(w, p);
      i++
    )
      tick(0.16);
    if (!available(w, p)) {
      afterOffer(w, round, p, false);
      continue;
    }
    const level = p.uses,
      kind = kindOf(p.form),
      cut = tiers[level][kind];
    const grade = policy.grades[(tries + seed) % policy.grades.length];
    const raw =
      Math.sin(seed * 12.98 + p.id * 7.56 + level * 49.31) * 43758.545;
    const { target, limit } = timing(kind, level, raw - Math.floor(raw));
    const mash = kind === "mash",
      early = kind === "ring" && seed % 2;
    const offset = grade
      ? Math.floor((cut[grade - 1] + (cut[grade] ?? 0)) / 2)
      : 0;
    const ms = mash
      ? grade === 4
        ? 2260
        : limit
      : grade
        ? target + (early ? -offset : offset)
        : limit + 1;
    const taps = mash && grade ? cut[grade - 1] : 0;
    const frames = Math.round(((ms / 1000) * 0.2) / DT);
    const stamp = (type, data = {}) => {
      const event = { type, i: p.i, tick: w.tick, ...data };
      events.push(event);
      assert(applyInput(w, event));
    };
    stamp("begin");
    for (let j = 0; j < frames && !w.done && !p.dead; j++) {
      if (
        Math.floor(((j + 1) * taps) / frames) > Math.floor((j * taps) / frames)
      ) {
        stamp("pulse");
        if (
          p.control.n === cut[3] ||
          (p.id === 6 && p.control.targets[0]?.dead)
        )
          break;
      }
      tick(0.2, true);
    }
    if (w.done || p.dead) continue;
    const value = mash ? p.control.n : Math.abs(ms - target);
    const g = rankFor(kind, value, level);
    if (!mash) assert.equal(g, grade);
    const detail = mash
      ? value + "/" + cut[3] + " 连点"
      : ms > limit
        ? "超时"
        : (kind === "quick" ? "" : early ? "早 " : "晚 ") + value + " ms";
    streak = g === 4 ? streak + 1 : 0;
    stamp("fire", { kind, level, g, detail, power: powers[g], streak });
    afterOffer(w, round, p, true);
    round.next = w.t + 2.55;
    tries++;
  }
  return { report: result(w, { version: 1, config, foes, events }), seconds };
}

// V1.1 full discovery adds 3.6s, repeats can be skipped. Include 6.6s intro once.
// These are scenario assumptions, not measured user dwell times.
const dwell = {
  fast: { newEgg: 7.78, duplicate: 4, betweenFights: 2 },
  typical: { newEgg: 19.78, duplicate: 8, betweenFights: 6 },
  explore: { newEgg: 36.78, duplicate: 12, betweenFights: 10 },
};
const one = (n) => Math.round(n * 10) / 10;
const mean = (xs) => one(xs.reduce((a, b) => a + b, 0) / xs.length);
function snapshot(s, wild, wins, seconds) {
  const opened = order.reduce((n, id) => n + (s.book[id]?.count ?? 0), 0);
  const found = discoveries(s.book),
    duplicates = opened - found;
  const minutes = {};
  for (const [name, d] of Object.entries(dwell)) {
    minutes[name] = one(
      (seconds +
        6.6 +
        s.fights * d.betweenFights +
        found * d.newEgg +
        duplicates * d.duplicate) /
        60,
    );
  }
  return {
    found,
    duplicates,
    wild,
    wins,
    fights: s.fights,
    battleMinutes: one(seconds / 60),
    minutes,
  };
}

async function campaign(index, skill, repeat, roster = "suggested") {
  const slots = new Map();
  const store = {
    read: async (k) => slots.get(k) ?? null,
    write: async (k, v) => slots.set(k, v),
  };
  let db = await rules.journal(store),
    s = db.value;
  assert.deepEqual(s, rules.fresh());
  async function save(edit) {
    const seq = s.seq;
    assert(await db.commit(seq, edit));
    const serialized = JSON.stringify(db.value);
    db = await rules.journal(store);
    s = db.value;
    assert.equal(JSON.stringify(s), serialized);
    assert.equal(await db.commit(seq, edit), false);
  }
  const seed = 12677 + index * 65537;
  const stars = rng(seed),
    reuse = rng(seed + 1),
    wildSeeds = rng(seed + 2);
  const chiefSeeds = gates.map((g, i) => rng(seed + 3 + i));
  const pick = rng(seed + 7);
  const stats = { seed, skill, repeat, roster, gates: [] };
  let seconds = 0,
    wild = 0,
    wins = 0;
  const progress = () => snapshot(s, wild, wins, seconds);
  const now = () => 1700000000000 + s.seq * 1000;
  async function rotate() {
    const pool = order.filter((id) => s.book[id]);
    const choose = () => pool.splice(Math.floor(pick() * pool.length), 1)[0];
    await save((n) =>
      rules.lineup(n, [choose(), choose(), n.team.find(isBoss) ?? choose()]),
    );
  }
  async function open() {
    const count = discoveries(s.book);
    const duplicate = count >= 3 && reuse() < repeat;
    const id = order[duplicate ? Math.floor(reuse() * count) : count];
    const previous = s.book[id],
      eggs = s.eggs,
      roll = stars();
    await save((n) => rules.hatch(n, id, roll, now()));
    assert.equal(s.pending.type, "egg");
    assert.equal(
      s.book[id].star,
      Math.max(previous?.star ?? 0, s.pending.star),
    );
    assert.equal(s.book[id].count, (previous?.count ?? 0) + 1);
    assert.equal(s.eggs, eggs - 1);
    if (duplicate) assert.equal(s.book[id].found, previous.found);
    assert.equal(discoveries(s.book), count + Number(!duplicate));
    for (const g of gates)
      assert.equal(rules.available(s, g.id), discoveries(s.book) >= g.count);
    await save((n) => {
      delete n.pending;
    });
    if (count < 2)
      assert.throws(() => rules.hatch(structuredClone(s), id, roll, now()));
  }
  async function fight(boss, source) {
    const { report, seconds: elapsed } = battle(
      s,
      boss,
      Math.floor(source() * 4294967296),
      policies[skill],
    );
    const old = s,
      joined = !!(boss && !s.book[boss] && report.won);
    if (!boss) {
      wild++;
      wins += Number(report.won);
    }
    seconds += elapsed;
    assert(validRecording(report.record));
    await save((n) => rules.settle(n, report, now()));
    const pending = s.pending;
    if (
      index === 0 &&
      joined &&
      boss === "eclipse" &&
      skill === "mixed" &&
      repeat === 0.15 &&
      roster === "suggested"
    )
      writeFileSync(
        "test-results/campaign-finale.json",
        JSON.stringify(Object.fromEntries(slots)),
      );
    assert.equal(pending.type, "report");
    assert.deepEqual(pending.battle, report);
    assert.equal(pending.joined, joined);
    assert.equal(s.eggs, old.eggs + (boss ? 0 : report.won ? 2 : old.shards));
    assert.equal(s.shards, boss || report.won ? old.shards : 1 - old.shards);
    assert.equal(s.fights, old.fights + 1);
    assert.equal(s.victories, old.victories + Number(report.won));
    if (quick || boss || wild === 1) replay(pending.battle);
    assert.throws(() => rules.settle(structuredClone(s), report, now()));
    await save((n) => {
      if (joined) {
        const team = [...n.team],
          oldChief = team.findIndex(isBoss);
        team[oldChief < 0 ? 2 : oldChief] = boss;
        rules.lineup(n, team);
      }
      delete n.pending;
    });
    if (joined) {
      assert.equal(s.book[boss].star, 5);
      assert.deepEqual(s.team.filter(isBoss), [boss]);
      const older = old.team.find(isBoss);
      if (older)
        assert.throws(() =>
          rules.lineup(structuredClone(s), [s.team[0], older, boss]),
        );
    }
  }
  // Take the proposed starter trio. Challenge at the first possible egg.
  while (discoveries(s.book) < order.length) {
    if (s.eggs) await open();
    else {
      if (roster === "rotate" && wild > 0 && wild % 3 === 0) await rotate();
      await fight(undefined, wildSeeds);
    }
    const gate = gates[stats.gates.length];
    if (!gate || !rules.available(s, gate.id)) continue;
    const at = progress(),
      source = chiefSeeds[stats.gates.length];
    assert.equal(at.found, gate.count);
    const challengers = [...s.team];
    while (!s.book[gate.id]) {
      const attempts = s.fights - at.fights;
      assert(
        attempts < 80,
        JSON.stringify({ skill, repeat, seed, gate: gate.id, attempts }),
      );
      // After three defeats rotate ordinary partners, retaining the last guardian.
      if (attempts && attempts % 3 === 0) await rotate();
      await fight(gate.id, source);
    }
    stats.gates.push({
      id: gate.id,
      challengers,
      unlock: at,
      clear: progress(),
      attempts: s.fights - at.fights,
    });
    // Control: archive the guardian after verifying recruitment and bring the original trio back.
    if (roster === "starter" && gate !== gates[3])
      await save((n) => rules.lineup(n, order.slice(0, 3)));
  }
  assert.equal(stats.gates.length, 4);
  assert.equal(Object.keys(s.book).length, 80);
  assert.equal(s.team.filter(isBoss)[0], gates[3].id);
  assert.equal(
    Object.values(s.book).reduce((n, e) => n + e.games, 0),
    s.fights * 3,
  );
  assert.equal(
    Object.values(s.book).reduce((n, e) => n + e.wins, 0),
    s.victories * 3,
  );
  assert.equal(
    3 + wins * 2 + Math.floor((wild - wins) / 2),
    progress().duplicates + order.length + s.eggs,
  );
  assert.equal((wild - wins) % 2, s.shards);
  stats.full = progress();
  // Post-game rematch is excluded from all timings. Keep a reloadable pending report.
  const { report } = battle(s, gates[0].id, seed, policies[skill]);
  await save((n) => rules.settle(n, report, now()));
  assert(!s.pending.joined);
  assert.equal(Object.keys(s.book).length, 80);
  replay(s.pending.battle);
  if (
    index === 0 &&
    skill === "mixed" &&
    repeat === 0.15 &&
    roster === "suggested"
  )
    writeFileSync(
      "test-results/campaign-save.json",
      JSON.stringify(Object.fromEntries(slots)),
    );
  return stats;
}

const runs = [];
const scenarios = quick
  ? [
      ["mixed", 0.15],
      ["novice", 0],
    ]
  : Object.keys(policies).flatMap((skill) =>
      [0, 0.15, 0.35].map((repeat) => [skill, repeat]),
    );
if (!quick)
  for (const skill of ["casual", "mixed"])
    for (const roster of ["rotate", "starter"])
      scenarios.push([skill, 0.15, roster]);
const summary = [];
for (const [skill, repeat, roster = "suggested"] of scenarios) {
  const group = [];
  for (let i = 0; i < rounds; i++)
    group.push(await campaign(i, skill, repeat, roster));
  runs.push(...group);
  const main = group.map((r) => r.gates[3].clear);
  const winRate = one(
    (100 * main.reduce((n, r) => n + r.wins, 0)) /
      main.reduce((n, r) => n + r.wild, 0),
  );
  const stageWins = gates.map((g, i) => {
    let won = 0,
      played = 0;
    for (const r of group) {
      const { unlock } = r.gates[i],
        previous = r.gates[i - 1]?.clear;
      won += unlock.wins - (previous?.wins ?? 0);
      played += unlock.wild - (previous?.wild ?? 0);
    }
    return Math.round((100 * won) / played);
  });
  summary.push({
    skill,
    repeat,
    roster,
    winRate,
    stageWins: stageWins.join("/"),
    unlock: gates
      .map((_, i) => mean(group.map((r) => r.gates[i].unlock.fights)))
      .join("/"),
    attempts: gates
      .map((_, i) => mean(group.map((r) => r.gates[i].attempts)))
      .join("/"),
    clearMin: gates
      .map((_, i) => mean(group.map((r) => r.gates[i].clear.minutes.typical)))
      .join("/"),
    fights: mean(main.map((r) => r.fights)),
    battleMin: mean(main.map((r) => r.battleMinutes)),
    fast: mean(main.map((r) => r.minutes.fast)),
    typical: mean(main.map((r) => r.minutes.typical)),
    explore: mean(main.map((r) => r.minutes.explore)),
    fullFights: mean(group.map((r) => r.full.fights)),
    fullMin: mean(group.map((r) => r.full.minutes.typical)),
  });
}
writeFileSync(
  quick ? "test-results/campaign-quick.json" : "test-results/campaign.json",
  JSON.stringify({ rounds, policies, dwell, summary, runs }, null, 2),
);
console.log(
  runs.length +
    " campaigns. Wild win % through the final guardian. Times in minutes.",
);
console.log(
  "In gate order: wild win % per stage, cumulative fights at unlock, attempts per guardian, cumulative minutes on first victory (typical dwell).",
);
console.table(
  summary.map(({ stageWins, unlock, attempts, clearMin, ...s }) => s),
);
console.table(
  summary.map(
    ({ skill, repeat, roster, stageWins, unlock, attempts, clearMin }) => ({
      skill,
      repeat,
      roster,
      stageWins,
      unlock,
      attempts,
      clearMin,
    }),
  ),
);
