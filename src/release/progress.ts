import { validRecording } from "../combat/input";
import type { BattleReport, Position } from "../combat";
import { species, card, isBoss, gates, discoveries } from "./catalog";
export type Entry = {
  star: number;
  found: number;
  liked: boolean;
  wins: number;
  games: number;
  count: number;
};
export type Channel = "score" | "ambient" | "sfx" | "voices";
type Preset = { team: string[]; positions?: Position[] };
export type Save = {
  presets?: (Preset | null)[];
  version: 1;
  seq: number;
  eggs: number;
  shards: number;
  nickname: string;
  audio: Record<Channel, boolean>;
  reduced: boolean;
  book: Record<string, Entry>;
  team: string[];
  positions?: Position[];
  fights: number;
  victories: number;
  pending?:
    | { type: "egg"; id: string; star: number; old: number }
    | { type: "report"; battle: BattleReport; prize: string; joined: boolean };
};
export function fresh(): Save {
  return {
    version: 1,
    seq: 0,
    eggs: 3,
    shards: 0,
    nickname: "海岛研究员",
    audio: { score: true, ambient: true, sfx: true, voices: true },
    reduced: false,
    book: {},
    team: [],
    fights: 0,
    victories: 0,
  };
}
export function available(s: Save, id: string) {
  return gates.some((g) => g.id === id && g.count <= discoveries(s.book));
}
function entry(star: number, found: number): Entry {
  return { star, found, liked: false, wins: 0, games: 0, count: 1 };
}
export function hatch(s: Save, id: string, r: number, now: number) {
  if (s.pending || s.eggs < 1 || isBoss(id) || !(r >= 0 && r < 1))
    throw Error("当前无法融合");
  const old = s.book[id]?.star || 0;
  if (old && s.team.length < 3) throw Error("先发现三种不同的伙伴");
  const star = r < 0.3 ? 1 : r < 0.6 ? 2 : r < 0.82 ? 3 : r < 0.95 ? 4 : 5;
  s.eggs--;
  if (!old) {
    s.book[id] = entry(star, now);
    if (s.team.length < 3) s.team.push(id);
  } else {
    s.book[id].star = Math.max(old, star);
    s.book[id].count++;
  }
  s.pending = { type: "egg", id, old, star };
}
function validTeam(s: Save, team: string[]) {
  return (
    team.length === Math.min(3, Object.keys(s.book).length) &&
    new Set(team).size === team.length &&
    team.every((id) => !!s.book[id] && species.has(id)) &&
    team.filter(isBoss).length <= 1
  );
}
export function lineup(s: Save, team: string[]) {
  if (s.team.length !== 3 || !validTeam(s, team))
    throw Error("请选三只不同的伙伴，最多一只神兽");
  s.team = [...team];
}
export function preset(s: Save, slot: number, load: boolean) {
  if (!natural(slot) || slot >= 3 || s.team.length !== 3 || s.pending)
    throw Error("无法调整队伍");
  const slots = s.presets ?? (s.presets = [null, null, null]);
  if (load) {
    const row = slots[slot];
    if (!row) throw Error("还没有保存该队伍");
    lineup(s, row.team);
    s.positions = row.positions?.map(([x, y]): Position => [x, y]);
  } else
    slots[slot] = {
      team: s.team.slice(),
      positions: s.positions?.map(([x, y]): Position => [x, y]),
    };
}
export function settle(s: Save, battle: BattleReport, now: number) {
  const { boss, team, positions } = battle.record.config;
  if (s.pending || (boss && !available(s, boss))) throw Error("战报无法结算");
  lineup(s, team);
  if (positions) s.positions = positions;
  let prize = "可再次挑战",
    joined = false;
  for (const id of team) {
    s.book[id].games++;
    if (battle.won) s.book[id].wins++;
  }
  s.fights++;
  if (battle.won) s.victories++;
  if (!boss) {
    if (battle.won) {
      s.eggs += 2;
      prize = "回收 2 颗蛋";
    } else if (s.shards) {
      s.shards = 0;
      s.eggs++;
      prize = "两片蛋壳合成了 1 颗蛋";
    } else {
      s.shards = 1;
      prize = "捡到一片蛋壳，再来一片就能合蛋";
    }
  } else if (battle.won) {
    if (s.book[boss]) prize = "再次击败了" + card(boss).name;
    else {
      s.book[boss] = entry(5, now);
      joined = true;
      prize = card(boss).name + " 加入研究所！";
    }
  }
  s.pending = { type: "report", battle, prize, joined };
}
function natural(n: number) {
  return Number.isSafeInteger(n) && n >= 0;
}
const star = (n: number) => natural(n) && n > 0 && n <= 5;
const positionsOK = (p?: Position[]) =>
  p === undefined ||
  (Array.isArray(p) &&
    p.length === 3 &&
    p.every(
      (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite),
    ));
export function valid(s: Save) {
  const ids = Object.keys(s.book),
    count = discoveries(s.book);
  if (
    s.version !== 1 ||
    ![s.eggs, s.seq, s.fights, s.victories].every(natural) ||
    s.victories > s.fights ||
    ![0, 1].includes(s.shards) ||
    typeof s.nickname !== "string" ||
    s.nickname.length > 36 ||
    typeof s.reduced !== "boolean" ||
    !Object.keys(fresh().audio).every(
      (k) => typeof s.audio[k as Channel] === "boolean",
    ) ||
    (count < 3 && (count + s.eggs !== 3 || s.fights !== 0)) ||
    !validTeam(s, s.team) ||
    !positionsOK(s.positions) ||
    (s.presets !== undefined &&
      (!Array.isArray(s.presets) ||
        s.presets.length !== 3 ||
        !s.presets.every(
          (p) =>
            p === null ||
            (Array.isArray(p.team) &&
              p.team.length === 3 &&
              validTeam(s, p.team) &&
              positionsOK(p.positions)),
        )))
  )
    return false;
  for (const id of ids) {
    const f = s.book[id];
    if (
      !species.has(id) ||
      !star(f.star) ||
      typeof f.liked !== "boolean" ||
      ![f.found, f.count, f.games, f.wins].every(natural) ||
      !f.count ||
      f.wins > f.games ||
      (isBoss(id) && !available(s, id))
    )
      return false;
  }
  const p = s.pending;
  if (p === undefined) return true;
  if (p.type === "egg")
    return (
      ids.includes(p.id) &&
      !isBoss(p.id) &&
      star(p.star) &&
      natural(p.old) &&
      s.book[p.id].star === Math.max(p.star, p.old)
    );
  if (
    p.type !== "report" ||
    !p.battle ||
    !p.battle.record ||
    !Array.isArray(p.battle.grades) ||
    typeof p.prize !== "string" ||
    typeof p.joined !== "boolean" ||
    [p.battle.highlight, p.battle.tip].some(
      (t) => t !== undefined && typeof t !== "string",
    ) ||
    typeof p.battle.won !== "boolean"
  )
    return false;
  const { record: r, contributions } = p.battle;
  if (!validRecording(r)) return false;
  const c = r.config;
  if (
    contributions !== undefined &&
    (!Array.isArray(contributions) ||
      contributions.length !== 3 ||
      contributions.some(
        (row, i) =>
          !row ||
          row.id !== c.team[i] ||
          ![
            row.casts,
            row.damage,
            row.healing,
            row.assists,
            row.ringOuts,
            row.knockouts,
            row.lures ?? 0,
            row.hugs ?? 0,
            row.boosts ?? 0,
            row.blocked ?? 0,
          ].every(natural),
      ))
  )
    return false;
  return (
    natural(c.seed) &&
    (!c.boss || available(s, c.boss)) &&
    validTeam(s, c.team) &&
    c.team.every(
      (id, i) => s.team[i] === id && c.stars[id] === s.book[id].star,
    ) &&
    Number.isFinite(p.battle.seconds) &&
    p.battle.seconds >= 0 &&
    natural(p.battle.knockouts) &&
    natural(p.battle.ringOuts) &&
    typeof p.battle.draw === "boolean" &&
    (!p.battle.draw || !p.battle.won) &&
    (!p.joined || !!(c.boss && s.book[c.boss] && p.battle.won)) &&
    p.battle.grades.every((n) => natural(n) && n <= 4)
  );
}
export interface StoragePort {
  read: (key: string) => Promise<string | null>;
  write: (key: string, data: string) => Promise<void>;
}
// Each operation consumes the last displayed sequence once. Both slots are checked before writing.
export async function journal(store: StoragePort) {
  const prefix = "whatthehatch.release.v1.";
  async function read() {
    const slots = await Promise.all(
      [0, 1].map(async (i) => {
        const raw = await store.read(prefix + i);
        if (raw === null || raw === "") return fresh();
        const state: Save = JSON.parse(raw);
        if (!valid(state) || state.seq % 2 !== i)
          throw Error("本地档案损坏或版本过新。已停止写入。");
        return state;
      }),
    );
    return slots[0].seq > slots[1].seq ? slots[0] : slots[1];
  }
  let current = await read(),
    locked = false;
  return {
    get value() {
      return current;
    },
    async commit(expected: number, edit: (s: Save) => void) {
      if (locked || expected !== current.seq) return false;
      locked = true;
      try {
        const next = await read();
        if (JSON.stringify(next) !== JSON.stringify(current))
          throw Error("另一窗口已更改进度，请刷新。");
        edit(next);
        next.seq = expected + 1;
        if (!valid(next)) throw Error("未通过存档校验，原记录已保留。");
        const key = prefix + (next.seq % 2),
          data = JSON.stringify(next);
        try {
          await store.write(key, data);
        } catch {
          if ((await store.read(key)) !== data)
            throw Error("写入失败，请检查存储空间。");
        }
        if ((await store.read(key)) !== data)
          throw Error("读回失败，请重新载入检查。");
        current = next;
        return true;
      } finally {
        locked = false;
      }
    },
  };
}
