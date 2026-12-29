import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate as nextTurn } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

// Bundle in memory so this check also works before the first release build.
// Only pure markup helpers run, without a DOM, WebGL or the user's storage.
const bundle = buildSync({
  stdin: {
    resolveDir: fileURLToPath(new URL("../src", import.meta.url)),
    contents: `
      export {cards, recipes, bosses} from "./content";
      export {entries} from "./release/journalEntries";
      export {gates} from "./release/catalog";
      export {repairs, honors} from "./release/island";
      export {repairs as fittings} from "./release/equipment";
      export {fresh, hatch, settle, lineup, preset, journal, valid} from "./release/progress";
      export {mixer, silent, toggle} from "./release/mixer";
      export {panel, repairsLog, observation} from "./release/ui";
    `,
  },
  platform: "node",
  format: "esm",
  loader: { ".css": "text", ".html": "text" },
  bundle: true,
  write: false,
});
const source = bundle.outputFiles[0].text + "\n//# sourceURL=v11-bundle.mjs";
const {
  cards,
  recipes,
  bosses,
  entries,
  gates,
  repairs,
  fittings,
  honors,
  fresh,
  hatch,
  settle,
  lineup,
  preset,
  journal,
  valid,
  mixer,
  silent,
  toggle,
  panel,
  repairsLog,
  observation,
} = await import(
  "data:text/javascript;base64," + Buffer.from(source).toString("base64")
);

const saveKeys = ["whatthehatch.release.v1.0", "whatthehatch.release.v1.1"];
const audioKey = "whatthehatch.mixer.v1";
function storage(initial) {
  const rows = new Map();
  if (initial) rows.set(saveKeys[initial.seq % 2], JSON.stringify(initial));
  return {
    rows,
    async read(key) {
      return rows.get(key) ?? null;
    },
    async write(key, value) {
      rows.set(key, value);
    },
  };
}

function report(s, boss, won = true) {
  const team = s.team.slice();
  const stars = Object.fromEntries(team.map((id) => [id, s.book[id].star]));
  return {
    won,
    draw: false,
    seconds: 12,
    knockouts: 0,
    ringOuts: 0,
    grades: [1, 4],
    record: {
      version: 1,
      events: [],
      config: { team, stars, seed: 42, ...(boss ? { boss } : {}) },
      foes: boss ? [boss] : ["cream-whale", "croc-phone", "cream-octo"],
    },
  };
}

test("80 unique journal records match the recipe book and render with their notes", () => {
  const ids = cards.map((c) => c.id);
  assert.equal(new Set(ids).size, 80);
  assert.deepEqual(Object.keys(entries).sort(), ids.sort());
  assert.equal(recipes.filter((c) => c.kind === "双生").length, 28);
  for (const field of ["story", "note"]) {
    const texts = Object.values(entries).map((e) =>
      e[field].replace(/\s/g, ""),
    );
    assert.equal(new Set(texts).size, 80, field);
  }
  for (const { id, gate } of cards) {
    const { story, note } = entries[id];
    assert(story.length >= (gate ? 130 : 65), id);
    assert(note.trim(), id);
    for (const other of bosses)
      if (other.id !== id) assert(!(story + note).includes(other.name), id);
    const html = observation({ book: { [id]: { star: 5 } } }, id);
    assert(html.includes(story) && html.includes(note), id);
  }
});

test("repairs unlock after the first boss win and medals count all discoveries exactly once", () => {
  assert.deepEqual(Object.keys(repairs).sort(), bosses.map((b) => b.id).sort());
  assert.equal(new Set(Object.values(repairs).map((r) => r.part)).size, 4);
  assert.deepEqual(
    fittings.map(([id]) => id),
    gates.map((g) => g.id),
  );
  assert.equal(new Set(fittings.map(([, model]) => model)).size, 4);
  assert.deepEqual(
    gates.map((g) => g.count),
    [12, 27, 42, 61],
  );
  const milestones = [10, 20, 50, 80];
  assert.deepEqual(Object.keys(honors).map(Number), milestones);
  assert.equal(new Set(Object.values(honors)).size, 4);
  const s = fresh(),
    awarded = [];
  function check(newDiscovery) {
    assert(valid(s));
    const count = Object.keys(s.book).length;
    const html = panel(s, {
      page: s.pending.type === "egg" ? "reveal" : "report",
    });
    const log = repairsLog(s);
    for (const n of milestones) {
      const earns = newDiscovery && n === count;
      assert.equal(
        html.includes(honors[n]),
        earns,
        "medal " + n + " at " + count,
      );
      if (earns) awarded.push(n);
    }
    assert.equal(
      (log.match(/class="earned"/g) ?? []).length,
      milestones.filter((n) => n <= count).length,
    );
    for (const { id, count: required } of gates) {
      const { part, clue, restored } = repairs[id];
      assert(part && clue && restored && log.includes(part), id);
      assert.equal(log.includes(restored), !!s.book[id], id);
      assert.equal(log.includes(clue), !s.book[id] && found >= required, id);
    }
    delete s.pending;
  }
  let found = 0;
  for (const { id } of recipes) {
    if (!s.eggs) {
      settle(s, report(s), 1);
      check(false);
    }
    hatch(s, id, 0.5, 2);
    found++;
    check(true);
    const gate = gates.find((g) => g.count === found);
    if (gate) {
      for (const [won, joined] of [
        [false, false],
        [true, true],
        [true, false],
      ]) {
        settle(s, report(s, gate.id, won), 3);
        assert.equal(s.pending.joined, joined);
        check(joined);
      }
    }
  }
  assert.deepEqual(awarded, milestones);
  if (!s.eggs) {
    settle(s, report(s), 4);
    check(false);
  }
  hatch(s, s.team[0], 0.99, 5);
  check(false);

  // Players can also defer the last challenge until every recipe is known.
  delete s.book.eclipse;
  settle(s, report(s, "eclipse"), 6);
  const final = panel(s, { page: "report" });
  assert(
    final.includes(honors[80]) && final.includes(repairs.eclipse.restored),
  );
});

// Frozen v1.0 shape, deliberately independent of fresh() and with a pending
// battle but no positions, presets, highlight, tip or separate audio record.
function legacy() {
  const team = ["croc-phone", "octo-umbrella", "clock-panda"];
  const book = Object.fromEntries(
    team.map((id) => [
      id,
      {
        star: 2,
        found: 123,
        liked: true,
        wins: 1,
        games: 1,
        count: 1,
      },
    ]),
  );
  const s = {
    version: 1,
    seq: 1,
    eggs: 2,
    shards: 0,
    reduced: true,
    nickname: "海岛研究员",
    audio: { score: false, ambient: true, sfx: true, voices: false },
    book,
    team,
    fights: 1,
    victories: 1,
  };
  s.pending = {
    type: "report",
    battle: report(s),
    prize: "回收 2 颗蛋",
    joined: false,
  };
  return s;
}

test("v1.0 pending report loads unchanged and accepts the next journal commit", async () => {
  const old = legacy(),
    port = storage(old);
  const j = await journal(port);
  assert.deepEqual(j.value, old);
  assert(panel(j.value, { page: "report" }).includes(old.pending.prize));
  for (const field of ["tip", "highlight"]) {
    await assert.rejects(
      j.commit(1, (s) => {
        s.pending.battle[field] = 23;
      }),
    );
  }
  assert.equal(port.rows.size, 1);
  assert(
    await j.commit(1, (s) => {
      delete s.pending;
    }),
  );
  assert.equal(port.rows.get(saveKeys[1]), JSON.stringify(old));
  delete old.pending;
  assert.deepEqual((await journal(port)).value, { ...old, seq: 2 });
});

function withBosses() {
  const s = legacy();
  delete s.pending;
  for (const { id } of recipes.slice(0, 30))
    s.book[id] = { ...s.book[s.team[0]] };
  for (const { id } of bosses.slice(0, 2)) {
    settle(s, report(s, id), 4);
    delete s.pending;
  }
  assert(valid(s));
  return s;
}

test("presets reject unavailable partners, duplicate members, two bosses and bad positions", async () => {
  for (const load of [true, false]) {
    assert.throws(() => preset(fresh(), 0, load));
    assert.throws(() => preset(legacy(), 0, load));
    for (const slot of [-1, 3, 1.5])
      assert.throws(() => preset(withBosses(), slot, load));
  }
  const s = withBosses();
  const port = storage(s),
    j = await journal(port);
  const [a, b] = s.team;
  await assert.rejects(j.commit(s.seq, (draft) => preset(draft, 1, true)));
  for (const bad of [
    [null, null],
    [{ team: null }, null, null],
    [{ team: [a, b] }, null, null],
    [{ team: [a, b, b] }, null, null],
    [{ team: [a, b, "bunny-crab"] }, null, null],
    [{ team: [a, "caldera", "tide"] }, null, null],
    [{ team: s.team, positions: [[0, 1]] }, null, null],
    [{ team: s.team, positions: [null, null, null] }, null, null],
    [
      {
        team: s.team,
        positions: [
          [0, 1],
          [0, 1],
          [0, NaN],
        ],
      },
      null,
      null,
    ],
  ]) {
    assert.equal(valid({ ...s, presets: bad }), false);
    await assert.rejects(
      j.commit(s.seq, (draft) => {
        draft.presets = bad;
      }),
    );
  }
  assert.equal(port.rows.size, 1);
  assert.deepEqual((await journal(port)).value, s);
});

test("three presets retain order and independent coordinates across save, reload and overwrite", async () => {
  const initial = withBosses(),
    port = storage(initial),
    j = await journal(port);
  const [a, b, c] = initial.team;
  const first = {
    team: [b, "caldera", a],
    positions: [
      [0.3, 0.5],
      [0.4, 0.2],
      [0.2, 0.7],
    ],
  };
  const second = { team: [c, b, a] };
  const last = {
    team: [a, b, "tide"],
    positions: [
      [0.2, 0.6],
      [0.3, 0.1],
      [0.3, 0.9],
    ],
  };
  const groups = [first, second, last];
  for (const [i, g] of groups.entries()) {
    assert(
      await j.commit(j.value.seq, (s) => {
        lineup(s, g.team);
        s.positions = structuredClone(g.positions);
        preset(s, i, false);
        s.team.reverse();
        if (s.positions) s.positions[0][0] = 0.1;
      }),
    );
  }
  const restored = await journal(port);
  assert.deepEqual(restored.value.presets, groups);
  for (const [i, g] of groups.entries()) {
    assert(
      await restored.commit(restored.value.seq, (s) => {
        preset(s, i, true);
        assert.deepEqual(s.team, g.team);
        assert.deepEqual(s.positions, g.positions);
        if (s.positions) s.positions[1][0] = 0.12;
        assert.deepEqual(s.presets[i], g);
        preset(s, i, true);
      }),
    );
    const { value } = await journal(port);
    assert.deepEqual(value.team, g.team);
    assert.deepEqual(value.positions, g.positions);
  }
  assert(await restored.commit(restored.value.seq, (s) => preset(s, 0, false)));
  assert.deepEqual((await journal(port)).value.presets, [last, second, last]);
});

test("queued volume changes preserve both journal slots while a battle settles", async () => {
  const old = legacy(),
    port = storage(old),
    j = await journal(port);
  let warnings = 0,
    unblock;
  const blocked = new Promise((resolve) => {
    unblock = resolve;
  });
  const writes = [];
  const audio = await mixer(
    {
      read: port.read,
      async write(key, data) {
        writes.push(key);
        if (writes.length === 1) await blocked;
        await port.write(key, data);
      },
    },
    j.value.audio,
    () => warnings++,
  );
  const { settings, persist } = audio;
  assert.deepEqual(settings.enabled, old.audio);
  assert(!silent(settings));
  toggle(settings);
  assert(silent(settings));
  persist();
  await nextTurn();
  assert.deepEqual(writes, [audioKey]);
  for (const level of [11, 54, 83]) {
    settings.levels.sfx = level;
    settings.enabled.voices = true;
    persist();
  }
  await nextTurn();
  assert.equal(writes.length, 1);
  assert.deepEqual(j.value.audio, old.audio);
  assert(
    await j.commit(1, (s) => {
      delete s.pending;
    }),
  );
  assert(await j.commit(2, (s) => settle(s, report(s), 10)));
  const before = saveKeys.map((k) => port.rows.get(k));
  assert.deepEqual(
    before.map((raw) => JSON.parse(raw).seq),
    [2, 3],
  );
  unblock();
  await nextTurn();
  assert.deepEqual(writes, [audioKey, audioKey]);
  assert.deepEqual(
    saveKeys.map((k) => port.rows.get(k)),
    before,
  );
  assert.deepEqual((await journal(port)).value, j.value);
  const reloaded = await mixer(port, j.value.audio, () => warnings++);
  assert.deepEqual(reloaded.settings, settings);
  assert(silent(reloaded.settings));
  toggle(reloaded.settings);
  assert(!silent(reloaded.settings));
  assert.equal(reloaded.settings.levels.sfx, 83);
  assert.equal(reloaded.settings.enabled.score, false);
  assert.equal(warnings, 0);
});

test("audio settings load valid channel values and ignore out-of-range or foreign data", async () => {
  const port = storage();
  const { audio } = legacy();
  const defaults = (await mixer(port, audio, assert.fail)).settings;
  port.rows.set(
    audioKey,
    JSON.stringify({
      muted: "yes",
      enabled: { score: true, ambient: 0, foreign: true },
      levels: { score: 0, ambient: 100, sfx: -1, voices: 101, foreign: 50 },
    }),
  );
  const { settings } = await mixer(port, audio, assert.fail);
  assert.deepEqual(settings, {
    muted: false,
    enabled: { ...audio, score: true },
    levels: { ...defaults.levels, score: 0, ambient: 100 },
  });
});

test("silent channels recover, malformed preferences and failed writes do not poison the queue", async () => {
  const port = storage();
  const muted = { score: false, ambient: false, sfx: false, voices: false };
  const seed = { ...muted };
  let warnings = 0;
  port.rows.set(audioKey, "{");
  const { settings, persist } = await mixer(
    {
      read: port.read,
      async write(key, data) {
        if (warnings === 1) throw Error("storage unavailable");
        await port.write(key, data);
      },
    },
    seed,
    () => warnings++,
  );
  assert.equal(warnings, 1);
  assert(silent(settings));
  toggle(settings);
  assert(!silent(settings));
  assert.deepEqual(seed, muted);
  persist();
  await nextTurn();
  assert.equal(warnings, 2);
  for (const c of Object.keys(settings.levels)) settings.levels[c] = 0;
  assert(silent(settings));
  toggle(settings);
  assert(!silent(settings));
  persist();
  await nextTurn();
  assert.deepEqual(JSON.parse(port.rows.get(audioKey)), settings);
  assert.equal(warnings, 2);
});
