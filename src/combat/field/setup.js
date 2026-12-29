// Stable, independently seeded movement, opportunity, input and rival streams.
// Rendering and audio never consume a sample from these streams.
import { all } from "../roster";
import { longArena } from "./ring";

export const cycle = 4.65;
export function stream(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// Wild-sized bodies have extra inertia, but impact still propagates into their
// shells. HP absorption is tuned separately from the speed of a deflection.
const chiefs = {
  77: { hp: 319, speed: 101, mass: 1.42, damage: 0.59, strain: 1.3 },
  78: { hp: 362, speed: 108, mass: 1.52, damage: 0.89, strain: 1.39 },
  79: { hp: 313, speed: 114, mass: 1.36, damage: 0.79, strain: 1.17 },
  80: { hp: 347, speed: 107, mass: 1.41, damage: 0.88, strain: 1.23 },
};
export const bossHealth = (slot) => chiefs[slot].hp;
const spawn = [
  [-161, 154],
  [0, 111],
  [161, 154],
];

function fighter(w, card, uid, angle) {
  const side = Number(uid >= 3),
    i = uid - side * 3,
    boss = !!(side && w.boss);
  const [x, startY] = boss ? [0, 120] : spawn[i],
    y = side ? -startY : startY;
  const a = angle[side],
    r = w.rand;
  const { hp, mass, speed } = boss ? chiefs[card.slot] : card;
  const radius = card.radius * (boss ? 1.42 : 1);
  const s = {
    hp,
    mass,
    speed,
    radius,
    strain: boss ? chiefs[card.slot].strain : 1,
    damage: boss ? chiefs[card.slot].damage : 1,
    color: card.color,
    skill: card.move,
    role: card.role,
  };
  return {
    uid,
    i,
    side,
    boss,
    card,
    form: card.form,
    id: card.n,
    s,
    hp,
    mass,
    rad: radius,
    x: (x * Math.cos(a) - y * Math.sin(a) + (r() - 0.5) * 45) * w.ring.width,
    y: (y * Math.cos(a) + x * Math.sin(a) + (r() - 0.5) * 50) * w.ring.depth,
    face: side ? Math.PI / 2 : -Math.PI / 2,
    phase: r() * 6,
    vx: 0,
    vy: 0,
    dx: 0,
    dy: 0,
    z: 0,
    vz: 0,
    thrower: null,
    roll: 0,
    scale: 1,
    squash: 0,
    spin: 0,
    bounce: 0,
    cushion: 1,
    expansion: 0,
    sticky: false,
    ice: false,
    ult: null,
    winding: false,
    drive: 0,
    hitLock: 0,
    flash: 0,
    action: 0,
    swing: 0,
    stun: 0,
    stress: 0,
    cd: 0.45 + r() * 0.52,
    think: 0,
    target: null,
    jet: 0,
    boost: null,
    star: null,
    taunt: null,
    buddy: null,
    shield: null,
    transfer: null,
    shelter: null,
    carry: null,
    gripped: null,
    braced: 0,
    friendly: 0,
    healed: 0,
    boosts: 0,
    lures: 0,
    hugs: 0,
    blocked: 0,
    missed: 0,
    offers: 0,
    contacts: 0,
    uses: 0,
    damage: 0,
    ko: 0,
    count: 0,
    turnAt: 0,
    dead: false,
    reason: "",
    last: null,
    lastTime: -10,
    lastUsed: -10,
    trail: card.slot === 17 ? [] : null,
  };
}

export function field(
  team,
  enemy,
  seed,
  emit = () => {},
  ring = longArena,
  options = {},
) {
  const boss = !!options.boss;
  if (
    team.length !== 3 ||
    enemy.length !== (boss ? 1 : 3) ||
    (boss && all[enemy[0]]?.id !== options.boss)
  )
    throw Error("切磋阵容不完整");
  const w = {
    seed,
    ring,
    aspect: ring.depth / ring.width,
    r: 300 * ring.width,
    t: 0,
    tick: 0,
    boss,
    first: !!options.first && !boss,
    done: false,
    win: null,
    effect: emit,
    effects: [],
    drops: [],
    pools: [],
    links: [],
    zones: [],
    log: [],
    nextHit: new Int32Array(36),
    timeout: 40,
    stats: { hits: 0, friendlyHits: 0, smashes: 0, biggest: 0, overlaps: 0 },
    rand: stream(seed),
    offerRand: stream(seed ^ 0x5817aa01),
    inputRand: stream(seed ^ 0x70259b39),
    ai: stream(seed ^ 0x1a492645),
    player: null,
    energy: 0.66,
    period: cycle,
    chance: null,
    previous: null,
    bot: null,
    botAt: 0,
    pets: [],
  };
  w.botAt = w.first ? 3.25 + w.ai() : 1.27 + w.ai() * 1.72;
  const angles = [(w.rand() - 0.5) * 0.67, (w.rand() - 0.5) * 0.67];
  w.pets = [...team, ...enemy].map((n, uid) => fighter(w, all[n], uid, angles));
  return w;
}
