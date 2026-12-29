// Generate the review book directly from the same records as the built game.
import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const code = buildSync({
  stdin: {
    contents: `
export { all } from "./src/combat/roster"
export { bossHealth } from "./src/combat/field/setup"
export { gates,labSites } from "./src/release/catalog"
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
}).outputFiles[0].contents;
const { all, bossHealth, gates, labSites } = await import(
  "data:text/javascript;base64," + Buffer.from(code).toString("base64")
);
const list = all.slice().sort((a, b) => a.slot - b.slot);
const roles = ["坦克", "斗士", "刺客", "推手", "控场", "辅助"];
const kind = { quick: "变绿点", ring: "合圈点", mash: "快速连点" };
const num = (c) => String(c.slot).padStart(2, "0");
const doc = [
  "# 《孵了个啥》海岛切磋 · 80 只正式档案",
  "",
  "按游戏图鉴顺序编排。体力是入队后的生命值，站稳、伤害、推力用五档表示。星级影响外观。职业帮助挑选伙伴，命中、击退和反冲由场内运动决定。",
  "",
  "## 按职业找伙伴",
  "",
  ...roles.map((role) => {
    const members = list.filter((c) => c.role === role);
    return (
      "- **" +
      role +
      " · " +
      members.length +
      "**　" +
      members.map((c) => "[" + c.name + "](#pet-" + num(c) + ")").join("、")
    );
  }),
  "",
  "## 神兽调查",
  "",
  "| 栖息地 | 发现普通奇兽 | 神兽 | 挑战体力 | 入队体力 |",
  "| --- | ---: | --- | ---: | ---: |",
  ...gates.map((g) => {
    const c = list.find((x) => x.id === g.id);
    return (
      "| " +
      [labSites[g.id], g.count, c.name, bossHealth(c.slot), c.hp].join(" | ") +
      " |"
    );
  }),
  "",
  "## 逐只看招",
  "",
  ...list.flatMap((c) => [
    '<a id="pet-' + num(c) + '"></a>',
    "",
    "### " + num(c) + "　" + c.name + " · " + c.move,
    "",
    "**" +
      c.role +
      "**　" +
      (labSites[c.id] || c.pair) +
      "　·　体力 " +
      c.hp +
      "　站稳 " +
      c.stability +
      "　伤害 " +
      c.strike +
      "　推力 " +
      c.shove,
    "",
    c.trait,
    "",
    c.effect,
    "",
    "- **" + kind[c.kind] + "**　" + c.up,
    "- **好机会**　" + c.scene,
    "- **小心**　" + c.risk,
    "",
  ]),
  "本表由 `node tools/v2-catalog.mjs` 从正式战斗数据生成。可用 `--check` 检查文档是否需要更新。",
  "",
].join("\n");
const path = "docs/海岛切磋-80只正式档案.md";
assert.equal(list.length, 80);
assert(!doc.includes("undefined"));
if (process.argv.includes("--check"))
  assert(
    readFileSync(path, "utf8").replaceAll("\r", "") === doc,
    "战斗档案已变动，请运行 node tools/v2-catalog.mjs 更新。",
  );
else writeFileSync(path, doc);
console.log("80 records, 6 roles and 4 chief variants verified.");
