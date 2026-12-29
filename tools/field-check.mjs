import assert from "node:assert/strict";
import { buildSync } from "esbuild";
const fields = buildSync({
  stdin: {
    contents: `
 export * from "./src/combat/field/physics";
 export {activate,material} from "./src/combat/field/skills";
 export {chargeSpeed} from "./src/combat/field/role-actions";
 export {all} from "./src/combat/roster";
 export {solve,bruise,blast} from "./src/combat/field/contact";
 export {practice,captions} from "./src/combat/field/practice";
 export {moves} from "./src/combat/field/moves";
 `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const {
  game,
  step,
  begin,
  release,
  activate,
  chargeSpeed,
  all,
  solve,
  bruise,
  blast,
  practice,
  captions,
  moves,
} = await import(
  "data:text/javascript;base64," +
    Buffer.from(fields.outputFiles[0].contents).toString("base64")
);

function field(n, helper = 5, enemy = 5) {
  const w = game([n, helper, 0], [enemy, 9, 2], 1192);
  const [p, m, t, b, c, d] = w.pets;
  for (const unit of w.pets) {
    unit.x = 0;
    unit.y = 0;
    unit.cd = 4;
    unit.stun = 3;
    unit.vx = unit.vy = 0;
  }
  m.x = -115;
  b.x = 125;
  t.dead = c.dead = d.dead = true;
  w.botAt = Infinity;
  w.energy = 1;
  w.chance = { p, at: 0, end: 2.75 };
  const advance = (frames) => {
    for (let i = 0; i < frames; i++) step(w);
  };
  const cast = (grade = 4) => {
    assert(begin(w, p));
    assert(release(w, p, grade));
  };
  return { w, p, m, t, b, c, d, advance, cast };
}

export function verifyRoles() {
  // Treatment is paid as four actual ticks; detached wires and dead bodies
  // never receive healing, and full HP clients can keep one short charge.
  for (const grade of [0, 1, 2, 3, 4]) {
    const { p, m, advance, cast } = field(13);
    m.hp -= 40;
    cast(grade);
    advance(80);
    assert.equal(p.healed, [10, 16, 20, 24, 32][grade]);
    assert.equal(m.hp, m.s.hp - 40 + p.healed);
  }
  {
    const { p, m, advance, cast } = field(13);
    m.dead = true;
    p.hp -= 40;
    cast();
    advance(80);
    assert.equal(p.healed, 16);
  }
  {
    const { p, m, advance, cast } = field(13);
    m.hp -= 40;
    cast();
    advance(14);
    assert.equal(p.healed, 8);
    m.y = 310;
    advance(65);
    assert.equal(p.healed, 8);
    assert.equal(p.ult.mate, null);
  }
  {
    const { p, m, advance, cast } = field(13);
    cast();
    advance(11);
    assert.equal(m.star.src, p);
    m.hp -= 16;
    advance(1);
    assert.equal(p.healed, 12);
    assert.equal(m.star, null);
    m.hp -= 16;
    advance(1);
    assert.equal(p.healed, 12);
  }
  {
    const { p, m, advance, cast } = field(13);
    m.hp -= 50;
    cast();
    m.hp = 0;
    advance(30);
    assert(m.dead);
    assert.equal(m.hp, 0);
    assert.equal(p.healed, 0);
  }
  // Two targets, without changing an ongoing charge or a windup.
  {
    const { p, b, c, d, advance, cast } = field(12);
    c.dead = d.dead = false;
    c.y = -125;
    d.y = 150;
    b.drive = 0.3;
    b.vx = -11;
    cast();
    advance(7);
    assert.equal(b.taunt.src, p);
    assert.equal(c.taunt.src, p);
    assert.equal(d.taunt, null);
    assert(b.drive > 0 && b.vx < 0);
    b.stun = 0;
    b.cd = 0;
    advance(14);
    assert.equal(b.taunt, null);
    assert.equal(p.lures, 1);
    advance(65);
    assert.equal(c.taunt, null);
  }
  {
    const { b, advance, cast } = field(12);
    b.winding = true;
    cast();
    advance(7);
    assert.equal(b.taunt, null);
  }
  {
    const { p, m, advance, cast } = field(14);
    m.x = -141;
    m.vx = -350;
    cast();
    advance(27);
    assert.equal(p.ult.mate, m);
    assert.equal(p.hugs, 1);
    assert(m.vx > -35 && p.vx < 0 && m.x > -256);
    assert.equal(m.hp, m.s.hp);
  }
  {
    const { p, m, cast } = field(15);
    cast();
    assert.equal(m.boost.src, p);
    assert.equal(chargeSpeed(m), 1.2);
    assert.equal(chargeSpeed(m), 1);
    assert.equal(p.boosts, 1);
  }
  {
    const { m, advance, cast } = field(15);
    cast();
    advance(121);
    assert.equal(m.boost, null);
  }
  for (const heavy of [true, false]) {
    const { w, p, b, advance, cast } = field(16, 1, heavy ? 9 : 5);
    if (heavy) activate(w, b, 4);
    cast();
    advance(49);
    assert.equal(p.ult.flung, heavy ? p : b);
  }
  {
    const { p, b, advance, cast } = field(17);
    cast();
    advance(15);
    assert(p.x < 0 && !p.ult.leapt);
    advance(30);
    assert.equal(p.ult.hit, b);
    assert(b.hp < b.s.hp);
  }
  {
    const { p, m, b, advance, cast } = field(17);
    p.x = -298;
    m.y = 160;
    b.x = -120;
    cast();
    advance(14);
    assert.equal(p.reason, "out");
    assert(!p.ult);
  }
  console.log("PASS role interactions");
}

const lookup = (slot) => all.find((c) => c.slot === slot).n;
verifyRoles();
assert.equal(Object.keys(moves).length, 62);
assert.equal(all.length, 80);
assert.equal(captions.length, 80);

// Active targeting is independent of turn order. A moving ally still collides
// at full force but takes only a quarter of the unrounded health loss.
for (const flip of [0, 1]) {
  for (const slot of [58, 1, 8, 60, 59]) {
    const { w, p, m, b, c, advance, cast } = field(lookup(slot), lookup(21));
    if (flip) for (const u of w.pets) u.side = 1 - u.side;
    p.x = -145;
    m.x = 127;
    b.x = -34;
    c.dead = false;
    c.x = 81;
    c.y = 55;
    activate(w, p, 4);
    advance(7);
    if (slot === 58) assert.equal(w.links[0]?.b, c);
    if (slot === 1) assert.equal(w.links[0]?.b, b);
    if (slot === 8) {
      assert.equal(w.links.length, 2);
    }
    if (slot === 60) assert.equal(p.ult.mate, b);
    if (slot === 59) {
      assert.equal(p.ult.target, b);
      assert.equal(p.ult.second, c);
    }
    assert(!m.gripped);
    for (const link of w.links) assert.notEqual(link.a.side, link.b.side);
    // No legal enemy, no fallback onto the teammate.
    const blank = field(lookup(slot));
    blank.b.z = 116;
    blank.b.vz = 0;
    blank.cast();
    blank.advance(9);
    assert(!blank.m.gripped);
    assert.equal(blank.w.links.length, 0);
  }
}
{
  const compare = (friend) => {
    const { w, p, b } = field(5, 1, 9);
    b.x = 67;
    p.vx = 468;
    if (friend) b.side = p.side;
    solve(w, p, b, true);
    return [p.vx, b.vx, b.s.hp - b.hp, p.s.hp - p.hp];
  };
  const enemy = compare(false),
    buddy = compare(true);
  assert.equal(buddy[0], enemy[0]);
  assert.equal(buddy[1], enemy[1]);
  assert.equal(buddy[2], Math.round(enemy[2] / 4));
  assert.equal(buddy[3], Math.round(enemy[3] / 4));
  assert(buddy[1] > 0 && buddy[2] > 0);
}
{
  const { w, p, b, cast, advance } = field(11, 9, 10);
  cast();
  advance(6);
  assert.equal(w.links.length, 1);
  activate(w, b, 4);
  advance(10);
  assert.equal(w.links.length, 0);
}
{
  const { w, p, m, b, cast, advance } = field(lookup(7), lookup(7));
  p.hp -= 12;
  m.hp -= 12;
  cast();
  activate(w, m, 4);
  const before = p.hp + m.hp;
  bruise(w, b, p, 387, 1, 0);
  assert.equal(before - (p.hp + m.hp), b.damage);
  assert.equal(p.blocked, 0);
  assert(m.blocked > 0 && m.transfer);
  advance(18);
}
{
  const { w, p, m, cast, advance } = field(lookup(48));
  m.hp = 3;
  cast();
  advance(1);
  assert.equal(m.hp, 3);
  m.hp = 0;
  advance(1);
  assert.equal(m.hp, 0);
  assert.equal(p.healed, 0);
  assert(m.dead);
}
{
  const { w, p, m, b } = field(lookup(5), 9);
  m.x = -90;
  b.x = 90;
  blast(w, p, 184, 349);
  assert(m.hp < m.s.hp);
  assert.equal(p.friendly, m.s.hp - m.hp);
  assert(m.vx < 0 && b.vx > 0);
}
{
  const { w, p, m, cast, advance } = field(lookup(58));
  const foe = w.pets[3];
  foe.x = 108;
  m.x = 284;
  m.y = 48;
  cast();
  advance(6);
  assert.equal(w.links[0].b, foe);
  assert(!m.gripped);
}
{
  const w = game([0, 1, 2], [8, 12, 13], 2635);
  while (!w.chance) step(w);
  const turn = w.chance;
  assert.equal(turn.end - turn.at, 2.75);
  assert(
    !begin(
      w,
      w.pets.find((p) => p !== turn.p),
    ),
  );
  while (turn === w.chance) step(w);
  assert(!begin(w, turn.p));
}
console.log(
  "PASS targeting, ally collision, simultaneous grabs, transfer and timing",
);

function check(w) {
  for (const p of w.pets) {
    assert(
      Number.isFinite(p.x + p.y + p.vx + p.vy + p.hp + p.z + p.mass + p.rad),
      p.card.name,
    );
    assert(p.hp >= 0 && p.hp <= p.s.hp && p.mass > 0 && p.rad > 0, p.card.name);
    if (p.gripped) assert.notEqual(p.gripped.side, p.side);
  }
  for (const x of w.links) assert.notEqual(x.a.side, x.b.side);
  for (const z of w.zones)
    assert(Number.isFinite(z.x + z.y + z.r + z.trigger + z.end));
}
let rows = [];
for (const c of all) {
  if (c.n >= 18) assert(moves[c.slot]);
  assert(captions[c.n]);
  for (let grade = 0; grade < 5; grade++) {
    const w = practice(c.n);
    const p = w.pets[0];
    assert.equal(p.card, c);
    assert(release(w, p, grade));
    assert.equal(p.ult.slot, c.slot);
    assert(Number.isFinite(p.ult.end));
    const u = p.ult;
    const end = u.end + 0.32;
    let zones = 0,
      types = new Set();
    while (!w.done && w.t < end) {
      step(w);
      check(w);
      zones = Math.max(zones, w.zones.length);
      w.zones.forEach((z) => types.add(z.kind));
    }
    if (grade === 4)
      rows.push(
        [
          c.slot,
          c.name,
          p.damage,
          p.healed,
          p.blocked,
          p.hugs,
          p.lures,
          p.boosts,
          Math.round(u.hitAt * 100) || "-",
          u.count,
          zones,
          [...types].join("+"),
          w.pets.filter((v) => v.side && v.reason === "out").length,
        ].join(" "),
      );
  }
}
if (process.argv.includes("--show"))
  console.log(rows.sort((a, b) => parseInt(a) - parseInt(b)).join("\n"));
console.log("PASS 400 preview runs");
for (const c of all.filter((c) => c.slot > 76)) {
  // The same species changes leverage only in its wild, oversized encounter.
  // A hold braces a guardian against bruises, but never cancels a shove.
  for (const boss of [false, true]) {
    const w = game(
      [8, 3, 9],
      boss ? [c.n] : [c.n, 0, 1],
      7108,
      undefined,
      undefined,
      boss ? { boss: c.id } : {},
    );
    const [p, , , b] = w.pets;
    for (const unit of w.pets) {
      unit.dead = unit !== p && unit !== b;
      unit.x = unit === b ? 124 : 0;
      unit.y = 0;
      unit.stun = 1;
    }
    activate(w, p, 3);
    for (let i = 0; i < 5; i++) step(w);
    const link = w.links[0];
    assert(link && link.b === b);
    assert(Math.abs(link.end - link.at - 1.03 * (boss ? 0.52 : 1)) < 1e-8);
    assert.equal(b.braced, boss ? link.end + 1.56 : 0);
    const vx = b.vx;
    blast(w, p, 180, 72);
    assert(b.vx > vx);
    const hp = b.hp;
    bruise(w, p, b, 250, 1, 0);
    const protectedHit = hp - b.hp;
    const after = b.hp;
    w.t = link.end + 1.57;
    bruise(w, p, b, 250, 1, 0);
    const normalHit = after - b.hp;
    assert(protectedHit > 0);
    if (boss) assert(protectedHit < normalHit);
    else assert.equal(protectedHit, normalHit);
  }
  const w = game([0, 1, 2], [c.n], 7, undefined, undefined, { boss: c.id });
  assert(w.boss && w.pets[3].boss);
  while (!w.done) {
    step(w);
    check(w);
  }
}
for (const c of all) {
  // Uniform coverage of every move from both sides at the same tick.
  const result = () => {
    const w = game([c.n, 1, 3], [c.n, 12, 7], c.slot * 2173);
    activate(w, w.pets[0], 4);
    activate(w, w.pets[3], 4);
    while (!w.done) {
      step(w);
      check(w);
      if (w.chance && !w.done) {
        assert(begin(w, w.chance.p));
        assert(release(w, w.player, 3));
      }
    }
    return [
      w.win,
      w.tick,
      w.pets.map((p) => [
        p.hp,
        p.x,
        p.y,
        p.lastUsed,
        p.uses,
        p.reason,
        p.ko,
        p.damage,
        p.healed,
      ]),
    ];
  };
  assert.deepEqual(result(), result());
}
console.log(
  "PASS four guardians, simultaneous launches and deterministic replays",
);

// Every pair collides from both seat orders. Start the cast after the opening
// run rather than leaving the two teams on opposite sides of the field.
if (process.argv.includes("--pairs")) {
  let tested = 0;
  for (const a of all)
    for (const b of all) {
      const trio = (n, x, y) => [n, n === x ? 4 : x, n === y ? 6 : y];
      const w = game(
        trio(a.n, 2, 9),
        trio(b.n, 1, 12),
        560107 + 80 * a.slot + b.slot,
      );
      w.botAt = Infinity;
      for (let i = 0; i < 45; i++) step(w);
      activate(w, w.pets[0], 4);
      activate(w, w.pets[3], 4);
      for (let i = 0; i < 246 && !w.done; i++) {
        step(w);
        check(w);
        for (const p of w.pets) {
          if (p.ult?.target) assert.notEqual(p.ult.target.side, p.side);
          if (p.ult?.slot === 60 && p.ult.mate)
            assert.notEqual(p.ult.mate.side, p.side);
          if (p.carry) assert.equal(p.carry.src.side, p.side);
          if (p.ult?.mate && p.ult.slot !== 60)
            assert.equal(p.ult.mate.side, p.side);
          if (p.ult?.second && p.ult.second !== p)
            assert.notEqual(p.ult.second.side, p.side);
        }
      }
      tested++;
    }
  console.log("PASS simultaneous signature pairs", tested);
}
