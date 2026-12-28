import {
  base,
  roster,
  isBoss,
  type Id,
  type Match,
  type Beast,
  info,
} from "./content";
import type { RecordInput } from "./battle";
type Finding = {
  star: number;
  found: number;
  liked: boolean;
  wins: number;
  played: number;
};
type Result =
  | { type: "hatch"; id: Id; star: number; old: number }
  | { type: "battle"; won: boolean; reward: string; record: RecordInput };
export type Save = {
  v: 1;
  seq: number;
  eggs: number;
  shards: number;
  team: Id[];
  book: Partial<Record<Id, Finding>>;
  wild: number;
  pending?: Result;
};
export const blank = (): Save => ({
  v: 1,
  seq: 0,
  eggs: 3,
  shards: 0,
  team: [],
  book: {},
  wild: 0,
});
export const owned = (s: Save) => roster.filter((id) => s.book[id]);
export const unlocked = (s: Save, m: Match) =>
  s.team.length === 3 &&
  (m === "wild" || (m === "caldera" ? s.wild > 0 : !!s.book.caldera));
const finding = (star: number, found: number) => ({
  star,
  found,
  wins: 0,
  played: 0,
  liked: false,
});
export function hatch(s: Save, id: Id, draw: number, now: number) {
  if (s.pending || !s.eggs || isBoss(id) || !base.includes(id))
    throw Error("无法使用该配方");
  const old = s.book[id]?.star || 0;
  if (old && s.team.length < 3) throw Error("先收集三种伙伴");
  const star =
    draw < 0.3 ? 1 : draw < 0.6 ? 2 : draw < 0.82 ? 3 : draw < 0.95 ? 4 : 5;
  s.eggs--;
  if (!old) {
    s.book[id] = finding(star, now);
    s.team.push(id);
  } else s.book[id]!.star = Math.max(old, star);
  s.pending = { type: "hatch", id, old, star };
}
export function settle(
  s: Save,
  record: RecordInput,
  won: boolean,
  now: number,
) {
  const m = record.match;
  if (s.pending || !unlocked(s, m) || s.team.join() !== record.team.join())
    throw Error("战报已过期");
  for (const id of s.team) {
    const f = s.book[id]!;
    f.played++;
    if (won) f.wins++;
  }
  let reward = "再次挑战";
  if (m === "wild") {
    s.wild++;
    if (won) {
      s.eggs += 2;
      reward = "回收了 2 颗蛋";
    } else if (s.shards) {
      s.shards = 0;
      s.eggs++;
      reward = "两片蛋壳合成了 1 颗蛋";
    } else {
      s.shards++;
      reward = "捡到 1 片蛋壳";
    }
  } else if (won) {
    reward = "已收服过，保留原队伍";
    if (!s.book[m]) {
      s.book[m] = finding(5, now);
      reward = info(m).name + " 加入了研究所";
    }
  }
  s.pending = { type: "battle", record, won, reward };
}
export function deploy(s: Save, b?: Beast) {
  if (s.team.length !== 3 || (b && !s.book[b])) throw Error("尚未收服");
  s.team = [base[0], base[1], b || base[2]];
}
const num = (n: number) => Number.isSafeInteger(n) && n >= 0;
function valid(s: Save) {
  const list = owned(s);
  const validTeam = (ids: Id[]) =>
    new Set(ids).size === ids.length &&
    ids.every((i) => list.includes(i)) &&
    ids.filter(isBoss).length <= 1;
  const p = s.pending;
  return (
    s.v === 1 &&
    num(s.seq) &&
    num(s.eggs) &&
    num(s.wild) &&
    [0, 1].includes(s.shards) &&
    validTeam(s.team) &&
    s.team.length === Math.min(3, list.length) &&
    list.length === Object.keys(s.book).length &&
    (list.length >= 3
      ? base.every((i) => s.book[i])
      : list.length + s.eggs === 3 && !list.some(isBoss)) &&
    list.every((i) => {
      const f = s.book[i]!;
      return (
        num(f.star) &&
        f.star > 0 &&
        f.star <= 5 &&
        num(f.found) &&
        num(f.played) &&
        num(f.wins) &&
        f.wins <= f.played &&
        typeof f.liked === "boolean"
      );
    }) &&
    (!p ||
      (p.type === "hatch"
        ? list.includes(p.id) &&
          !isBoss(p.id) &&
          num(p.old) &&
          p.old <= 5 &&
          num(p.star) &&
          p.star > 0 &&
          p.star <= 5
        : p.type === "battle" &&
          typeof p.reward === "string" &&
          typeof p.won === "boolean" &&
          p.record.version === 1 &&
          num(p.record.seed) &&
          p.record.team.length === 3 &&
          validTeam(p.record.team) &&
          ["wild", "caldera", "eclipse"].includes(p.record.match) &&
          p.record.taps.every(
            (t, i, inputs) =>
              Number.isFinite(t) && t >= 0 && (!i || inputs[i - 1] <= t),
          )))
  );
}
type Store = Pick<Storage, "getItem" | "setItem">;
export function journal(store: Store) {
  const key = "WhatTheHatch.slice.v1.";
  function read() {
    const slots = [0, 1].map((n) => {
      const raw = store.getItem(key + n);
      if (raw === null) return blank();
      const s: Save = JSON.parse(raw);
      if (!valid(s) || s.seq % 2 !== n) throw Error("存档校验失败");
      return s;
    });
    return slots.sort((a, b) => b.seq - a.seq)[0];
  }
  let current = read();
  function commit(seq: number, edit: (s: Save) => void) {
    if (current.seq !== seq) return current;
    const next = read();
    if (JSON.stringify(next) !== JSON.stringify(current))
      throw Error("请刷新加载另一窗口的新进度");
    edit(next);
    if (!valid(next)) throw Error("进度校验失败");
    next.seq++;
    const raw = JSON.stringify(next),
      slot = key + (next.seq % 2);
    try {
      store.setItem(slot, raw);
    } catch {
      if (store.getItem(slot) !== raw) throw Error("请检查存储空间后重试");
    }
    if (store.getItem(slot) !== raw) throw Error("请重试保存");
    return (current = next);
  }
  return { read, commit };
}
