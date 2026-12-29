// Run "node tools/field-sim.mjs 160" to sample every animal from both sides.
// In each block of 240, all 80 rotate through every seat. Opposing rosters are paired
// across QTE profiles to distinguish opponent variance from input changes.
import { buildSync } from "esbuild";
import assert from "node:assert/strict";
import {
  Worker,
  isMainThread,
  workerData,
  parentPort,
} from "node:worker_threads";
import { availableParallelism } from "node:os";
import { mkdirSync, writeFileSync } from "node:fs";

const block = Number(process.argv[2] || 160);
const baseSeed = Number(process.argv[3] || 2931);
assert(block > 0 && Number.isInteger(block));
const code = isMainThread
  ? buildSync({
      stdin: {
        contents: `
 export * from './src/combat/field/physics';
 export {all} from './src/combat/roster';
 export {encounter} from './src/combat/encounter';
 export {stream} from './src/combat/field/setup';
 export {timing,tiers} from './src/combat/timing';
 export {launchRate,inputRate,durations} from './src/combat/show/tempo';
 `,
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
      format: "esm",
      platform: "node",
    }).outputFiles[0].contents
  : workerData.code;
const {
  all,
  encounter,
  game,
  step,
  begin,
  release,
  stream,
  timing,
  tiers,
  launchRate,
  inputRate,
  durations,
  DT,
} = await import(
  "data:text/javascript;base64," + Buffer.from(code).toString("base64")
);
const profiles = {
  idle: [0, 0, 0, 0, 0, 0],
  late: [0.76, 0.55, 0.39, 0.06, 0, 0],
  casual: [0.91, 0.04, 0.2, 0.43, 0.25, 0.08],
  strong: [1, 0, 0, 0, 1, 0],
  perfect: [1, 0, 0, 0, 0, 1],
};
function run(job) {
  const { team, foes, seed, mode, boss, first } = job;
  const w = game(team, foes, seed, undefined, undefined, { first, boss });
  const random = stream(seed ^ 0x255aaa4);
  let previous = null,
    choose,
    launch,
    grade,
    early = 0;
  const profile = profiles[mode];
  while (!w.done) {
    step(w);
    if (w.done) break;
    if (w.player && w.tick >= launch) assert(release(w, w.player, grade));
    if (w.chance && previous !== w.chance) {
      previous = w.chance;
      choose =
        random() < profile[0]
          ? w.tick +
            Math.floor((0.22 + random() * (mode === "late" ? 1.47 : 0.49)) / DT)
          : Infinity;
    }
    if (w.chance && w.tick >= choose) {
      const p = w.chance.p;
      assert(begin(w, p));
      let ticket = random();
      grade = 0;
      while (grade < 4 && (ticket -= profile[grade + 1]) >= 0) grade++;
      const level = Math.min(1, p.uses),
        kind = p.card.kind;
      const { target, limit } = timing(kind, level, w.inputRand());
      const cut = tiers[level][kind];
      const ms =
        grade === 0
          ? limit
          : kind === "mash"
            ? grade === 4
              ? (cut[3] - 1) * 108
              : limit
            : target + (cut[grade - 1] + (cut[grade] || 0)) * 0.5;
      launch =
        w.tick +
        Math.round(
          (durations[grade] * launchRate + (inputRate * ms) / 1000) / DT,
        );
    }
  }
  assert(w.tick <= 2400);
  const entries = w.pets.map((p) => {
    assert(
      Number.isFinite(p.hp + p.vx + p.vy + p.x + p.y + p.z) &&
        p.hp >= 0 &&
        p.hp <= p.s.hp,
    );
    assert(p.friendly >= 0);
    if (p.dead && p.time < 1.58) early++;
    return [
      p.card.slot,
      p.side,
      w.win === p.side ? 1 : 0,
      +(p.uses > 0),
      p.uses,
      p.damage,
      p.friendly,
      p.healed,
      p.hugs,
      p.lures,
      p.boosts,
      p.ko,
      p.dead ? p.time : w.t,
      +(p.reason === "out"),
      +(p.reason === "hp"),
      p.blocked,
    ];
  });
  return [w.win, w.t, w.stats.overlaps, early, entries];
}

function sample(random, list, forced = []) {
  const ids = forced.slice();
  while (ids.length < 3) {
    const x = list[Math.floor(random() * list.length)];
    if (
      ids.includes(x) ||
      (all[x].slot >= 77 && ids.some((n) => all[n].slot >= 77))
    )
      continue;
    ids.push(x);
  }
  return ids;
}
const countKeys = [
  "games",
  "win",
  "cast",
  "uses",
  "damage",
  "friendly",
  "healed",
  "hugs",
  "lures",
  "boosts",
  "ko",
  "life",
  "out",
  "hp",
  "blocked",
];
const percent = (n) => Number((100 * n).toFixed(2));

if (!isMainThread) {
  parentPort.postMessage(workerData.batch.map(run));
} else {
  const list = all.map((c) => c.n);
  const normal = list.filter((n) => all[n].slot < 77);
  const byId = (id) => all.find((c) => c.id === id).n;
  const start = ["croc-phone", "octo-umbrella", "clock-panda"].map(byId);
  const opening = encounter(0, true).map(byId);
  const jobs = [];
  const roles = ["坦克", "斗士", "刺客", "控场", "推手", "辅助"];
  const seed = stream(baseSeed);
  const randomSeed = () => Math.floor(seed() * 0x100000000);
  for (let i = 0; i < block; i++) {
    const team = sample(seed, list, [i % 80]),
      foes = sample(seed, normal, [normal[(i * 11 + 31) % 76]]);
    team.unshift(...team.splice(i % 3));
    foes.unshift(...foes.splice((i + 1) % 3));
    const s = randomSeed();
    for (const mode of Object.keys(profiles))
      jobs.push({ name: mode, mode, seed: s, team, foes });
    const wild = encounter(s, false).map(byId);
    jobs.push({ name: "island", mode: "casual", seed: s, team, foes: wild });
    jobs.push({
      name: "first-ordinary",
      mode: "casual",
      seed: s,
      team: start,
      foes: wild,
    });
    jobs.push({
      name: "mirror",
      mode: "strong",
      seed: s,
      team: foes,
      foes: team,
    });
    let reserve;
    do {
      reserve = sample(seed, list, [...team.slice(1)])[2];
    } while (reserve === team[0]);
    jobs.push({
      name: "swap",
      mode: "strong",
      seed: s,
      team: [reserve, ...team.slice(1)],
      foes,
    });
    jobs.push({
      name: "first",
      mode: "casual",
      seed: s,
      team: start,
      foes: opening,
      first: true,
    });
    jobs.push({
      name: "first-late",
      mode: "late",
      seed: s,
      team: start,
      foes: opening,
      first: true,
    });
    for (const boss of all.filter((c) => c.slot >= 77)) {
      const challengers = sample(
        seed,
        list.filter((n) => all[n].slot < 77),
      );
      jobs.push({
        name: boss.id,
        mode: "casual",
        seed: s,
        team: challengers,
        foes: [boss.n],
        boss: boss.id,
      });
      jobs.push({
        name: boss.id + "-perfect",
        mode: "perfect",
        seed: s,
        team: challengers,
        foes: [boss.n],
        boss: boss.id,
      });
      jobs.push({
        name: boss.id + "-start",
        mode: "casual",
        seed: s,
        team: start,
        foes: [boss.n],
        boss: boss.id,
      });
    }
    for (const role of roles) {
      jobs.push({
        name: role,
        mode: "strong",
        seed: s,
        team: sample(
          seed,
          list.filter((n) => all[n].role === role),
        ),
        foes,
      });
    }
  }
  const threads = Math.min(
    6,
    Math.max(1, availableParallelism() - 2),
    Math.ceil(jobs.length / 200),
  );
  const out = [];
  const batchSize = Math.ceil(jobs.length / threads);
  await Promise.all(
    Array.from(
      { length: threads },
      (_, k) =>
        new Promise((resolve, reject) => {
          const batch = jobs.slice(k * batchSize, (k + 1) * batchSize);
          const worker = new Worker(new URL(import.meta.url), {
            workerData: { code, batch },
          });
          worker.on("message", (data) => {
            out[k] = data;
          });
          worker.on("error", reject);
          worker.on("exit", (status) =>
            status ? reject(Error("Worker " + status)) : resolve(),
          );
        }),
    ),
  );
  const totals = {},
    roster = all
      .map((c) => ({
        name: c.name,
        slot: c.slot,
        role: c.role,
        ...Object.fromEntries(countKeys.map((k) => [k, 0])),
      }))
      .sort((a, b) => a.slot - b.slot);
  let swapChanges = 0,
    baseline,
    seen = 0;
  out.flat().forEach(([won, t, overlaps, early, entries], idx) => {
    const { name } = jobs[idx];
    if (name === "strong") baseline = won;
    if (name === "swap" && baseline !== won) swapChanges++;
    const row = (totals[name] ??= {
      games: 0,
      won: 0,
      draw: 0,
      time: 0,
      overtime: 0,
      overlaps: 0,
      early: 0,
      out: 0,
      hp: 0,
    });
    row.games++;
    row.won += +(won === 0);
    row.draw += +(won === 2);
    row.time += t;
    row.overtime += +(t >= 40);
    row.overlaps += overlaps;
    row.early += early;
    for (const values of entries) {
      const [slot] = values,
        c = roster[slot - 1];
      row.out += values[13];
      row.hp += values[14];
      if (name !== "strong" && name !== "mirror") continue;
      c.games++;
      countKeys.slice(1).forEach((key, i) => (c[key] += values[i + 2]));
    }
    seen++;
  });
  for (const row of Object.values(totals)) {
    const games = row.games;
    for (const k of ["won", "draw", "overtime"])
      row[k] = percent(row[k] / games);
    for (const k of ["time", "overlaps", "early", "out", "hp"])
      row[k] = Number((row[k] / games).toFixed(3));
  }
  for (const c of roster) {
    for (const k of countKeys.slice(1))
      c[k] = Number((c[k] / Math.max(1, c.games)).toFixed(3));
  }
  const result = {
    baseSeed,
    seen,
    swaps: percent(swapChanges / block),
    totals,
    roster,
  };
  const path = "test-results/field-" + block + "-" + baseSeed + ".json";
  mkdirSync("test-results", { recursive: true });
  writeFileSync(path, JSON.stringify(result, null, 2) + "\n");
  console.log({ seen, baseSeed, swapChanges, block, path });
  console.table(totals);
  const byWin = roster.slice().sort((a, b) => a.win - b.win);
  console.table(byWin.slice(0, 5).concat(byWin.slice(-5)));
}
