import { buildSync } from "esbuild";
import { strict as assert } from "node:assert";
buildSync({
  stdin: {
    contents:
      "export * from './src/p2/battle';export * from './src/p2/content';export * from './src/p2/progress';export * from './src/p2/renderer'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: "esm",
  outfile: "test-results/slice.mjs",
});
const {
  Fight,
  base,
  roster,
  info,
  rank,
  tier,
  geometry,
  blank,
  hatch,
  settle,
  journal,
  deploy,
} = await import("../test-results/slice.mjs");
for (const id of roster) {
  assert(info(id).name);
  for (const low of [true, false]) {
    const { vertices, indices } = geometry(id, 1, low);
    assert(
      vertices.every(Number.isFinite) &&
        indices.every((i) => i < vertices.length / 11),
    );
    console.log(
      id,
      low ? "battle" : "full",
      vertices.length / 11,
      indices.length / 3,
    );
  }
}
for (const id of [base[0], base[1]])
  for (const [d, n] of [
    [105, 3],
    [275, 2],
    [455, 1],
  ])
    for (const sign of [-1, 1]) {
      assert.equal(rank(id, 1050 + sign * d, 0), n);
      assert.equal(rank(id, 1050 + sign * (d + 1), 0), n - 1);
    }
const mem = new Map();
let mode = 0;
const store = {
  getItem: (k) => mem.get(k) ?? null,
  setItem: (k, v) => {
    if (mode === 1) throw Error();
    mem.set(k, v);
    if (mode === 2) throw Error();
  },
};
const db = journal(store);
let s = blank();
const commit = (f) => (s = db.commit(s.seq, f));
mode = 1;
assert.throws(() => commit((n) => hatch(n, base[0], 0, 1)));
assert.equal(db.read().eggs, 3);
mode = 2;
for (const id of base) {
  commit((n) => hatch(n, id, 0.99, 1));
  assert.deepEqual(journal(store).read(), s);
  assert.deepEqual(
    db.commit(s.seq - 1, () => assert.fail()),
    s,
  );
  commit((n) => delete n.pending);
  if (id !== base[2]) assert.throws(() => commit((n) => hatch(n, id, 0.2, 2)));
}
const record = (match, seed) => ({
  match,
  team: [...s.team],
  seed,
  taps: [],
  version: 1,
});
for (const win of [false, false, true]) {
  commit((n) => settle(n, record("wild", 1), win, 1));
  commit((n) => delete n.pending);
}
assert.equal(s.eggs, 3);
commit((n) => hatch(n, base[0], 0.1, 2));
assert.equal(s.book[base[0]].star, 5);
commit((n) => delete n.pending);
for (const match of ["wild", "caldera", "eclipse"]) {
  for (const strategy of [0, 1, 2, 3]) {
    let wins = 0,
      seconds = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const f = new Fight(record(match, seed));
      for (let ms = 0; !f.finished; ms += 20) {
        assert(ms < 100000);
        f.advance(ms);
        const q = f.cue;
        if (q && strategy) {
          const tap = tier(q.unit.id) === "tap";
          if (
            tap
              ? q.count < [0, 2, 5, 7][strategy] &&
                ms - q.start >= 110 * (q.count + 1)
              : ms - q.start >= [0, 705, 850, 1040][strategy]
          )
            f.press(ms);
        }
      }
      if (seed <= 4)
        for (const hz of [30, 60, 120]) {
          const r = new Fight(f.record, true);
          for (let n = 0; !r.finished; n++) r.advance((n * 1000) / hz);
          assert.deepEqual(r.units, f.units);
          assert.equal(r.won, f.won);
        }
      wins += Number(f.won);
      seconds += f.time / 1000;
    }
    console.log(match, strategy, wins, Math.round(seconds / 80));
  }
  if (match !== "wild") {
    commit((n) => settle(n, record(match, 1), true, 1));
    commit((n) => {
      delete n.pending;
      deploy(n, match);
    });
    assert.equal(s.team.filter((i) => !base.includes(i)).length, 1);
  }
}
mem.set([...mem.keys()][0], "bad");
assert.throws(() => journal(store));
