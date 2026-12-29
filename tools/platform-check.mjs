// Exercise identical inputs under each shipping build's aliases and defines.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import { unzipSync } from "fflate";
import { channels, coreVersion, options, target } from "./channels/index.mjs";

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const baseline = "docs/releases/xhs/1.0.0/";
const record = readJson(baseline + "record.json");
assert.equal(
  record.sha256["WhatTheHatch-minitool.zip"],
  "554c986821a83b59cf68c6522d073accfacd85da0cdbc1a3d4b3a42266007209",
);
for (const [name, hash] of Object.entries(record.sha256))
  assert.equal(
    sha(readFileSync(baseline + name)),
    hash,
    "Archive changed: " + name,
  );

async function rules(channel, root = process.cwd()) {
  const result = await build({
    ...options(channel),
    stdin: {
      resolveDir: root,
      contents: `
      export {all} from "./src/combat/roster";
      export {game,begin,release,step} from "./src/combat/field/physics";
      export {rankFor,timing} from "./src/combat/timing";
    `,
    },
    format: "esm",
    bundle: true,
    minify: true,
    write: false,
  });
  return import(
    "data:text/javascript;base64," +
      Buffer.from(result.outputFiles[0].contents).toString("base64") +
      "#" +
      channel.adapter
  );
}

function trace({ all, game, begin, release, step, rankFor, timing }, i) {
  const team = [i, (i + 13) % all.length, (i + 37) % all.length];
  const chief = all.find((c) => c.slot === 77 + (i % 4));
  const boss = i % 5 === 0;
  const foes = boss ? [chief.n] : team.map((n) => (n + 7) % all.length);
  const world = game(
    team,
    foes,
    92717 + i,
    undefined,
    undefined,
    boss ? { boss: chief.id } : {},
  );
  const samples = createHash("sha256");
  let grade, cast;
  while (!world.done) {
    step(world);
    assert(world.tick <= 2400);
    if (!world.done && world.player && world.tick >= cast)
      assert(release(world, world.player, grade));
    if (!world.done && world.chance && world.tick % 11 === 0) {
      const p = world.chance.p;
      assert(begin(world, p));
      const level = Math.min(1, p.uses),
        kind = p.card.kind;
      const { target, limit } = timing(kind, level, world.inputRand());
      const input = kind === "mash" ? 4 + (i % 12) : (i % 7) * 72;
      grade = rankFor(kind, input, level);
      cast = world.tick + Math.ceil((target || limit) / 50);
      samples.update(JSON.stringify([world.tick, p.uid, grade, cast]));
    }
    if (world.tick % 30 === 0 || world.done)
      samples.update(
        JSON.stringify(
          world.pets.map((p) => [
            p.x,
            p.y,
            p.z,
            p.hp,
            p.dead,
            p.uses,
            p.reason,
          ]),
        ),
      );
  }
  return [world.tick, world.win, samples.digest("hex")];
}

const expected = await rules(await target("web"));
const reference = expected.all.map((_, i) => trace(expected, i));
let shared;
for (const id of Object.keys(channels)) {
  const channel = await target(id);
  const manifest = readJson("dist/manifests/" + id + ".json");
  assert.equal(manifest.channel, id);
  assert.equal(manifest.version, channel.version);
  assert.equal(manifest.coreVersion, coreVersion);
  assert.equal(manifest.sharedSha256, (shared ??= manifest.sharedSha256));
  const bytes = readFileSync(manifest.path);
  assert.equal(sha(bytes), manifest.sha256);
  const files = unzipSync(bytes);
  assert.equal(Object.keys(files).length, manifest.files);
  for (const [name, data] of Object.entries(files))
    assert(
      readFileSync("dist/" + channel.directory + "/" + name).equals(data),
      name,
    );
  if (channel.exhibit) continue;
  const code = Buffer.from(files["app.js"]).toString();
  if (id === "web") {
    assert(!/miniToolEnv|rewardAuthor/.test(code));
    assert(readFileSync(channel.localEntry).equals(files["app.js"]));
  }
  if (id === "xhs") {
    const reward = readJson("channels/xhs/publish.json").rewardAbility;
    assert.equal(code.includes("rewardAuthor"), reward.rewardEnabled);
    assert(!code.includes("localStorage"));
  }
  const candidate = await rules(channel);
  assert.deepEqual(candidate.all, expected.all);
  for (const [i, card] of candidate.all.entries())
    assert.deepEqual(trace(candidate, i), reference[i], id + " / " + card.id);
  console.log(
    "PASS",
    id,
    reference.length,
    "seeded fights",
    manifest.sharedSha256,
  );
}
if (process.argv[2]) {
  const snapshot = await rules(await target("web"), resolve(process.argv[2]));
  assert.deepEqual(snapshot.all, expected.all);
  for (const [i, card] of snapshot.all.entries())
    assert.deepEqual(trace(snapshot, i), reference[i], "snapshot / " + card.id);
  console.log("PASS historical checkout", reference.length, "seeded fights");
}
