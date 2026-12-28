import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
mkdirSync("test-results", { recursive: true });
buildSync({
  entryPoints: ["src/content.ts"],
  outfile: "test-results/content.mjs",
  format: "esm",
  bundle: true,
});
const { life, materials, recipes, bosses, cards, pairId, threshold, notes } =
  await import("../test-results/content.mjs");
const expected = new Set();
for (const a in life)
  for (const b in materials)
    if (a !== b) {
      assert.equal(pairId(a, b), pairId(b, a));
      expected.add(pairId(a, b));
    }
assert.equal(expected.size, 76);
for (const card of recipes) assert(expected.delete(card.id), card.id);
assert.equal(expected.size, 0);
assert.equal(bosses.length, 4);
assert.deepEqual(
  bosses.map((b) => threshold(b.gate)),
  [12, 27, 42, 61],
);
for (const k of ["name", "slot", "id", "move"])
  assert.equal(new Set(cards.map((c) => c[k])).size, cards.length, k);
for (const c of cards) {
  assert(c.slot > 0 && c.slot <= 80 && Number.isInteger(c.slot));
  assert(
    c.idea.trim() &&
      c.move.trim() &&
      c.name.trim() &&
      (!c.gate || c.mechanic.trim()),
  );
  const image = readFileSync("review/art/" + Math.ceil(c.slot / 16) + ".png");
  assert.equal(image.readUInt32BE(16), 1254);
  assert.equal(image.readUInt32BE(20), 1254);
}
for (const id in notes) assert(cards.some((c) => c.id === id));
console.log("76 unique pairs, 4 bosses, 80 art slots OK");
const list = [
  "# 候选全表 · P1",
  "",
  "以下含剧透。评审时建议先用观察台看图。表格由 npm run check 生成。",
  "",
  "生命为" +
    Object.values(life).join("、") +
    "。其余搭档为" +
    Object.entries(materials)
      .filter(([id]) => !(id in life))
      .map(([, v]) => v)
      .join("、") +
    "。",
  "",
  "| 图位 | 配方 | 名称 | 视觉与动作 | 招式 |",
  "|---|---|---|---|---|",
  ...cards.map((c) => [c.slot, c.pair, c.name, c.idea, c.move].join(" | ")),
  "",
  ...bosses.map(
    (c) =>
      "## " +
      c.name +
      " · " +
      c.gate +
      "%（" +
      threshold(c.gate) +
      " 种）\n\n" +
      c.mechanic +
      "\n",
  ),
];
writeFileSync("docs/catalog.md", list.join("\n"));
// Economy only. Win and duplicate frequencies are independent hypotheses.
function run(count, win, repeat) {
  let seed = 481;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const limits = bosses.map((b) => threshold(b.gate, count));
  const samples = Array.from({ length: 10000 }, () => {
    let species = 3,
      eggs = 0,
      shard = 0,
      fights = 0,
      hatches = 3;
    const hits = [];
    while (species < limits[3]) {
      if (!eggs) {
        if (++fights > 500) throw Error("deadlock");
        if (random() < win) eggs += 2;
        else if (++shard === 2) {
          eggs++;
          shard = 0;
        }
      } else {
        eggs--;
        hatches++;
        if (random() >= repeat && limits.includes(++species)) hits.push(fights);
      }
    }
    assert.equal(hits.length, 4);
    return [...hits, hatches];
  });
  const percentile = (k, p) =>
    samples.map((s) => s[k]).sort((a, b) => a - b)[
      Math.floor(p * samples.length)
    ];
  return {
    count,
    win,
    repeat,
    limits,
    median: limits.map((_, i) => percentile(i, 0.5)),
    p90: percentile(3, 0.9),
    hatches: percentile(4, 0.5),
  };
}
const stats = [
  [76, 0.7, 0],
  [76, 0.7, 0.1],
  [76, 0.5, 0.1],
  [76, 0, 0],
  [76, 1, 0],
  [63, 0.7, 0],
  [90, 0.7, 0],
].map((args) => run(...args));
assert.equal(stats[3].median[3], 116);
assert.equal(stats[4].median[3], 29);
console.log(JSON.stringify(stats));
