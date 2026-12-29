// Full V2 lifecycle without DOM or cheats. Use public progress actions for every award.
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
const root = "test-results/v2";
mkdirSync(root, { recursive: true });
const source = buildSync({
  stdin: {
    contents: `
export * from "./src/combat/field/physics"
export {stream} from "./src/combat/field/setup"
export * from "./src/combat/roster"
export * from "./src/combat/settlement"
export * from "./src/combat/encounter"
export {scores} from "./src/release/skillSounds"
export {validRecording} from "./src/combat/input"
export {journal,hatch,settle,lineup,available,preset} from "./src/release/progress"
export {gates,suggestions} from "./src/release/catalog"`,
    resolveDir: process.cwd(),
  },
  platform: "node",
  format: "esm",
  bundle: true,
  write: false,
}).outputFiles[0].contents;
const {
  all,
  game,
  step,
  begin,
  release,
  stream,
  scores,
  settleMatch,
  validRecording,
  encounter,
  sampleTeam,
  cardFor,
  journal,
  hatch,
  settle,
  lineup,
  available,
  preset,
  gates,
  suggestions,
} = await import(
  "data:text/javascript;base64," + Buffer.from(source).toString("base64")
);
const report = {
  foes: 0,
  draws: 0,
  played: 0,
  perfect: 0,
  ringOuts: 0,
  knockouts: 0,
  maxBytes: 0,
  bossAttempts: {},
  campaigns: [],
};
const actors = new Set();
function coverage() {
  for (const key of ["id", "slot", "n", "form", "move", "effect", "trait"])
    assert.equal(new Set(all.map((c) => c[key])).size, 80, key);
  assert.equal(new Set(all.map((c) => c.role)).size, 6);
  assert.equal(
    new Set(all.map((c) => JSON.stringify(scores[c.slot]))).size,
    80,
  );
  for (const c of all) {
    assert(scores[c.slot]?.length > 1);
    assert.equal(cardFor(c.id), c);
    assert(["mash", "quick", "ring"].includes(c.kind));
    for (const key of [
      "hp",
      "speed",
      "mass",
      "grip",
      "radius",
      "shove",
      "stability",
      "strike",
    ])
      assert(c[key] > 0, c.id + " " + key);
  }
}
coverage();
const ids = (team) => team.map((id) => cardFor(id).n);
function play(config, replay = null) {
  const { team, seed, boss, first } = config;
  const foes = replay?.foes || encounter(seed, first, boss);
  const w = game(ids(team), ids(foes), seed, undefined, undefined, {
    boss,
    first,
  });
  const events = [],
    rng = stream(seed ^ 242);
  let choice = -1,
    fire = -1,
    rank = 0,
    cursor = 0;
  while (!w.done) {
    if (replay) {
      while (
        cursor < replay.events.length &&
        replay.events[cursor].tick === w.tick
      ) {
        const event = replay.events[cursor++],
          p = w.pets[event.i];
        if (event.type === "begin") assert(begin(w, p));
        if (event.type === "fire") assert(release(w, p, event.g));
      }
    } else {
      if (w.chance && choice < 0) choice = w.tick + 19 + Math.floor(rng() * 59);
      if (!w.chance) choice = -1;
      if (w.chance && w.tick >= choice) {
        const p = w.chance.p;
        if (begin(w, p)) {
          events.push({ tick: w.tick, type: "begin", i: p.i });
          fire = w.tick + (p.card.kind === "mash" ? 27 : 19);
          rank = rng() > 0.5 ? 4 : Math.floor(rng() * 4);
        }
        choice = -1;
      }
      if (w.player && w.tick === fire - 4)
        events.push({ tick: w.tick, type: "shot", i: w.player.i, g: rank });
      if (w.player && w.tick === fire) {
        const i = w.player.i;
        assert(release(w, w.player, rank));
        events.push({ tick: w.tick, type: "fire", i, g: rank });
      }
    }
    step(w);
    assert(w.tick <= 2400);
  }
  if (replay) assert.equal(cursor, replay.events.length);
  return settleMatch(config, foes, replay?.events || events, w);
}

async function run(seed) {
  const data = {},
    port = {
      read: async (key) => data[key] ?? null,
      write: async (k, v) => {
        data[k] = v;
        report.maxBytes = Math.max(report.maxBytes, Buffer.byteLength(v));
      },
    };
  const db = await journal(port);
  const rng = stream(seed),
    nextSeed = () => Math.floor(rng() * 4294967296);
  const commit = async (fn) => {
    assert(await db.commit(db.value.seq, fn));
    assert.deepEqual(
      (await journal(port)).value,
      JSON.parse(JSON.stringify(db.value)),
    );
  };
  const ack = () =>
    commit((s) => {
      delete s.pending;
    });
  const counts = {};
  async function fight(boss) {
    const before = db.value;
    const config = {
      team: before.team.slice(),
      stars: Object.fromEntries(
        Object.entries(before.book).map(([id, v]) => [id, v.star]),
      ),
      first: !before.fights,
      seed: nextSeed(),
    };
    if (boss) config.boss = boss;
    const result = play(config);
    assert(validRecording(result.record));
    for (const c of result.contributions) if (c.casts) actors.add(c.id);
    assert.deepEqual(
      play(config, JSON.parse(JSON.stringify(result.record))),
      result,
    );
    await commit((s) => settle(s, result, s.seq + 1));
    const s = db.value;
    assert.equal(s.fights, before.fights + 1);
    assert.throws(() => settle(s, result, s.seq));
    assert.equal(
      s.eggs - before.eggs,
      boss ? 0 : result.won ? 2 : before.shards,
    );
    if (!boss)
      assert.equal(s.shards, result.won ? before.shards : 1 - before.shards);
    if (boss && s.pending.joined)
      assert(s.book[boss] && s.book[boss].star === 5);
    if (boss === "eclipse" && s.pending.joined)
      writeFileSync(root + "/finale.json", JSON.stringify(data));
    report.played++;
    report.draws += Number(result.draw);
    report.perfect += result.grades.filter((g) => g === 4).length;
    report.knockouts += result.knockouts;
    report.ringOuts += result.ringOuts;
    if (!boss) report.foes++;
    if (Object.keys(s.book).length === 80)
      writeFileSync(root + "/save.json", JSON.stringify(data));
    await ack();
  }
  for (const id of suggestions.slice(0, 76)) {
    assert(!db.value.book[id]);
    while (!db.value.eggs) {
      assert(db.value.fights < 300);
      if (db.value.fights)
        await commit((s) =>
          lineup(s, sampleTeam(Object.keys(s.book), nextSeed())),
        );
      await fight();
    }
    await commit((s) => hatch(s, id, rng(), s.seq + 1));
    await ack();
    if (Object.keys(db.value.book).length === 3)
      await commit((s) => preset(s, 0, false));
    for (const { id: boss } of gates) {
      if (!available(db.value, boss) || db.value.book[boss]) continue;
      counts[boss] = 0;
      while (!db.value.book[boss]) {
        counts[boss]++;
        assert(counts[boss] <= 100, boss + " challenge");
        await commit((s) =>
          lineup(s, sampleTeam(Object.keys(s.book), nextSeed())),
        );
        await fight(boss);
      }
    }
  }
  await commit((s) => preset(s, 0, true));
  assert.deepEqual(db.value.team, suggestions.slice(0, 3));
  assert.equal(Object.keys(db.value.book).length, 80);
  await fight();
  const { fights, victories } = db.value;
  report.campaigns.push({ seed, fights, victories, counts });
  for (const [id, n] of Object.entries(counts))
    report.bossAttempts[id] = (report.bossAttempts[id] || 0) + n;
}
const rounds = Number(process.argv[2] || 3);
for (let i = 0; i < rounds; i++) await run(673927 + i * 527);
report.animalsCast = actors.size;
writeFileSync(root + "/campaign.json", JSON.stringify(report, null, 2));
console.log(
  "V2 campaigns, settlement, fresh journal re-reads and exact replays",
  report,
);
