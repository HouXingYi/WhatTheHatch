import { base, type Id, type Match, info, tier, rank } from "./content";
export type Unit = {
  id: Id;
  foe: boolean;
  x: number;
  y: number;
  hp: number;
  max: number;
  vx: number;
  vy: number;
  attack: number;
  hurt: number;
  shield: number;
  delay: number;
  big: boolean;
};
type Point = { x: number; y: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const grades = ["错过", "命中", "强击", "完美"];
export type RecordInput = {
  version: 1;
  match: Match;
  team: Id[];
  seed: number;
  taps: number[];
};
export class Fight {
  units: Unit[] = [];
  real = 0;
  tick = 0;
  radius = 1;
  finished = false;
  won = false;

  feedback = "";
  cue?: { unit: Unit; target: Unit; start: number; count: number };
  danger?: { boss: Unit; spots: Point[]; angle: number; start: number };
  private cursor = 0;
  private next = 70;
  private index = 0;
  private nextDanger = 53;
  private slow = 0;
  private until = 0;
  private seed: number;
  constructor(
    public record: RecordInput,
    replay = false,
  ) {
    this.seed = record.seed;
    const add = (id: Id, i: number, foe: boolean, big = false) => {
      const hp = big ? (id === "caldera" ? 434 : 418) : 100;
      this.units.push({
        id,
        foe,
        x: (foe ? 1 : -1) * (big ? 0.4 : 0.52),
        y: big ? 0 : (i - 1) * 0.46,
        hp,
        max: hp,
        vx: 0,
        vy: 0,
        attack: 40 + i * 9,
        hurt: 0,
        shield: 0,
        delay: 0,
        big,
      });
    };
    record.team.forEach((id, i) => add(id, i, false));
    if (record.match === "wild")
      base.forEach((id, i) => add(id, (i + record.seed) % 3, true));
    else add(record.match, 0, true, true);
    if (!replay) this.cursor = record.taps.length;
  }
  private rand() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  get time() {
    return (this.real * 1000) / 60;
  }
  press(ms: number) {
    if (this.finished || !this.cue) return;
    const taps = this.record.taps;
    const timestamp = Math.max(this.time, ms, taps[taps.length - 1] || 0);
    taps.push(timestamp);
    this.cursor++;
    this.input(timestamp);
  }
  private input(ms: number) {
    const q = this.cue;
    if (!q) return;
    if (tier(q.unit.id) === "tap" && ++q.count < 7) return;
    this.resolve(ms);
  }
  private hit(u: Unit, v: Unit, n: number, push: number) {
    if (v.hp <= 0) return;
    const d = distance(u, v) || 1;
    if (v.shield > this.tick) {
      n *= 0.19;
      push *= 0.17;
    }
    if (v.big) push *= 0.37;
    v.hp = Math.max(0, v.hp - Math.round(n));
    v.vx += (push * (v.x - u.x)) / d;
    v.vy += (push * (v.y - u.y)) / d;
    v.hurt = this.tick + 13;
  }
  private resolve(ms: number) {
    const { unit: u, target: v, start, count } = this.cue!;
    this.cue = undefined;
    const level = rank(u.id, Math.min(ms - start, 1600), count),
      k = [0, 0.54, 0.81, 1][level];
    this.feedback = grades[level] + " · " + info(u.id).move;
    this.until = this.tick + 75;
    if (!k || u.hp <= 0) return;
    u.delay = this.tick + 33;
    const before = this.units.reduce((a, t) => a + t.hp, 0);
    if (u.id === base[1]) {
      for (const ally of this.units)
        if (!ally.foe && ally.hp > 0) {
          ally.shield = this.tick + Math.round(160 * k);
          ally.x *= 0.8;
          ally.y *= 0.8;
        }
      this.feedback += " · 全队护盾";
      return;
    }
    if (u.id === base[0]) {
      if (v.hp > 0) {
        v.attack += 42 * k;
        if (this.danger && v.id === "caldera") {
          this.danger = undefined;
          this.feedback += " · 打断";
        }
        this.hit(u, v, 62 * k, 0.047 * k);
      }
    } else if (u.id === "caldera") {
      for (const f of this.units)
        if (f.foe)
          this.hit(
            u,
            f,
            ((distance(f, v) < 0.47 ? 54 : 0) +
              (distance(u, f) < 0.52 ? 21 : 0)) *
              k,
            0.028 * k,
          );
    } else {
      const sun = u.id === "eclipse";
      for (const f of this.units)
        if (f.foe)
          this.hit(
            u,
            f,
            (sun ? 47 : 34) * k,
            (sun ? 0.058 : distance(u, f) < 0.63 ? 0.034 : 0) * k,
          );
    }
    const amount = before - this.units.reduce((a, t) => a + t.hp, 0);
    this.feedback += amount ? "  −" + amount : " · 落空";
  }
  advance(ms: number) {
    const target = Math.floor(ms * 0.06 + 1e-7);
    while (this.real < target && !this.finished) {
      while (
        this.cursor < this.record.taps.length &&
        this.record.taps[this.cursor] < ((this.real + 1) * 1000) / 60 - 1e-7
      )
        this.input(this.record.taps[this.cursor++]);
      this.real++;
      if (this.cue && this.time - this.cue.start >= 1600)
        this.resolve(this.time);
      if (this.cue && ++this.slow % 6 !== 0) continue;
      this.step();
    }
  }
  get charge() {
    return this.danger ? (this.tick - this.danger.start) / 103 : 0;
  }
  private step() {
    const t = ++this.tick;
    if (t > this.until) this.feedback = "";
    this.radius = Math.max(0.59, 1 - Math.max(0, t - 960) / 3000);
    const live = this.units.filter((u) => u.hp > 0),
      team = live.filter((u) => !u.foe),
      foes = live.filter((u) => u.foe);
    if (!foes.length || !team.length || t >= 2400) {
      this.won = !!team.length && !foes.length;
      this.finished = true;
      this.cue = undefined;
      return;
    }
    const nearest = (u: Unit, others: Unit[]) =>
      others.reduce((a, b) => (distance(u, a) < distance(u, b) ? a : b));
    if (foes[0].big && t >= this.nextDanger) {
      const boss = foes[0];
      this.danger = {
        boss,
        spots: team.map((v) => ({ x: v.x, y: v.y })),
        angle: Math.PI + (this.rand() - 0.5) * 2.1,
        start: t,
      };
      this.nextDanger = t + 313;
    }
    if (this.danger && this.charge >= 1) {
      const { boss, spots, angle } = this.danger;
      const lava = boss.id === "caldera";
      let hits = 0;
      for (const v of team) {
        const a = Math.atan2(v.y - boss.y, v.x - boss.x);
        if (
          lava
            ? spots.some((p) => distance(p, v) < 0.29)
            : Math.cos(a - angle) < 0.926
        ) {
          this.hit(boss, v, lava ? 32 : 31, 0.043);
          hits++;
        }
      }
      this.feedback = info(boss.id).move + " · 命中 " + hits + " 只";
      this.until = t + 66;
      boss.delay = t + 42;
      this.danger = undefined;
    }
    if (t >= this.next && !this.cue) {
      const unit = team[this.index++ % team.length];
      this.cue = {
        unit,
        target: nearest(unit, foes),
        start: this.time,
        count: 0,
      };
      this.next = t + 121;
    }
    for (const u of live) {
      if (u.hp <= 0) continue;
      const v = nearest(u, u.foe ? team : foes),
        d = distance(u, v) || 0.001;
      const range = u.big || v.big ? 0.406 : 0.29;
      if (d > range && this.danger?.boss !== u) {
        const s = u.big ? 0.0032 : 0.0042;
        u.x += (s * (v.x - u.x)) / d;
        u.y += (s * (v.y - u.y)) / d;
      } else if (t >= u.attack && d <= range + 0.02) {
        this.hit(
          u,
          v,
          (u.big ? 19 : u.foe ? 18 : 10) * (0.8 + this.rand() * 0.42),
          u.big ? 0.021 : 0.01,
        );
        u.attack = t + (u.big ? 43 : 64);
        u.delay = t + 16;
      }
      for (const other of live)
        if (other !== u) {
          const r = distance(u, other) || 0.001,
            offset = (other.big || u.big ? 0.369 : 0.255) - r;
          if (offset > 0) {
            u.x += (0.2 * offset * (u.x - other.x)) / r;
            u.y += (0.2 * offset * (u.y - other.y)) / r;
          }
        }
      u.x += u.vx;
      u.y += u.vy;
      u.vx *= 0.923;
      u.vy *= 0.923;
      if (Math.hypot(u.x, u.y) > this.radius) {
        u.hp = 0;
        this.feedback = info(u.id).name + " 出界";
        this.until = t + 48;
      }
    }
    if (this.cue?.unit.hp === 0) this.cue = undefined;
  }
}
