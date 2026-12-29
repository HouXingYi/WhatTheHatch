import { buildSync } from "esbuild";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

mkdirSync("test-results", { recursive: true });
buildSync({
  stdin: {
    contents:
      "export * from './src/release/progress';export * from './src/release/catalog';export {recipes} from './src/content'",
    resolveDir: process.cwd(),
  },
  platform: "node",
  format: "esm",
  bundle: true,
  outfile: "test-results/progress.mjs",
});
const {
  fresh,
  available,
  valid,
  journal,
  hatch,
  settle,
  lineup,
  key,
  parts,
  recipes,
  gates,
  suggestions,
} = await import("../test-results/progress.mjs");
const rolls = [0, 0.3, 0.6, 0.82, 0.95];
function choose(s, id, r = 0.947) {
  hatch(s, id, r, 0);
  assert(valid(s));
  delete s.pending;
}
function opening() {
  const s = fresh();
  for (const id of suggestions.slice(0, 3)) choose(s, id);
  return s;
}
function pay(s, won = false, boss, draw = false) {
  const stars = Object.fromEntries(
    Object.entries(s.book).map(([id, f]) => [id, f.star]),
  );
  const record = {
    version: 1,
    config: { team: s.team.slice(), boss, stars, seed: 42 },
    foes: boss ? [boss] : suggestions.slice(0, 3),
    events: [],
  };
  settle(
    s,
    { won, draw, record, seconds: 12, grades: [], knockouts: 0, ringOuts: 0 },
    0,
  );
  assert(valid(s));
  assert.throws(() => settle(s, s.pending.battle, 0));
  delete s.pending;
}
for (const { id } of recipes) {
  assert.equal(key(...parts(id)), id);
  for (const [index, r] of rolls.entries()) {
    const s = fresh();
    hatch(s, id, r, 0);
    assert.equal(s.pending.star, index + 1);
    assert.equal(s.eggs, 2);
    assert.throws(() => hatch(s, id, 0.98, 0));
    delete s.pending;
    assert.throws(() => hatch(s, id, 0.98, 0));
    assert(valid(s));
  }
}
const s = opening();
assert.throws(() => hatch(s, "cat-phone", 0.91, 0));
pay(s);
assert.deepEqual([s.eggs, s.shards], [0, 1]);
pay(s, false, undefined, true);
assert.deepEqual([s.eggs, s.shards], [1, 0]);
pay(s, true);
assert.deepEqual([s.eggs, s.shards], [3, 0]);
for (const id of ["caldera", "bad-id"])
  assert.throws(() => hatch(s, id, 0.01, 0));
for (const roll of [1, -1, NaN, Infinity])
  assert.throws(() => hatch(s, s.team[0], roll, 0));
for (const r of [0.99, 0, 0.92]) choose(s, s.team[0], r);
assert.equal(s.book[s.team[0]].star, 5);
assert.equal(s.book[s.team[0]].count, 4);
for (const g of gates) {
  while (
    Object.keys(s.book).filter((id) => id.includes("-")).length < g.count
  ) {
    assert(!available(s, g.id));
    assert.throws(() => pay(s, true, g.id));
    if (!s.eggs) pay(s, true);
    choose(s, recipes.find((c) => !s.book[c.id]).id);
  }
  assert(available(s, g.id));
  const resources = [s.eggs, s.shards];
  pay(s, false, g.id);
  assert(!s.book[g.id]);
  pay(s, true, g.id);
  const record = structuredClone(s.book[g.id]);
  pay(s, true, g.id);
  assert.deepEqual(s.book[g.id], record);
  assert.deepEqual([s.eggs, s.shards], resources);
  if (g !== gates[0])
    assert.throws(() => lineup(s, [g.id, gates[0].id, s.team[1]]));
  lineup(s, [g.id, ...s.team.slice(1)]);
  assert(valid(s));
}
const store = new Map();
let fail = "",
  writes = 0;
const port = {
  async read(k) {
    return store.get(k) ?? null;
  },
  async write(k, data) {
    writes++;
    if (fail === "before") throw Error("fail");
    store.set(k, data);
    if (fail === "after") throw Error("fail");
  },
};
const a = await journal(port),
  b = await journal(port),
  edit = (n) => hatch(n, suggestions[0], 0.952, 2500);
fail = "before";
await assert.rejects(a.commit(0, edit));
assert.deepEqual(a.value, fresh());
fail = "after";
assert.deepEqual(await Promise.all([a.commit(0, edit), a.commit(0, edit)]), [
  true,
  false,
]);
await assert.rejects(b.commit(0, edit));
assert.equal(writes, 2);
assert.equal(a.value.pending.star, 5);
assert.equal(a.value.eggs, 2);
assert.deepEqual((await journal(port)).value, a.value);
assert.equal(await a.commit(0, edit), false);
fail = "";
await a.commit(1, (n) => delete n.pending);
assert.equal(store.size, 2);
const good = Array.from(store.keys())[1];
for (const invalid of [
  "{",
  JSON.stringify({ ...s, version: 2 }),
  JSON.stringify({ ...a.value, eggs: 9 }),
]) {
  store.set(good, invalid);
  await assert.rejects(journal(port));
  assert.equal(store.get(good), invalid);
}
console.log(
  "380 recipe rolls, 4 milestones, reward accounting, invalid saves, concurrent clicks and interrupted storage passed.",
);
