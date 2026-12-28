import { cards } from "../content";
export const base = ["croc-phone", "octo-umbrella", "clock-panda"] as const;
export const beasts = ["caldera", "eclipse"] as const;
export const roster = [...base, ...beasts] as const;
export type Id = (typeof roster)[number];
export type Beast = (typeof beasts)[number];
export type Match = Beast | "wild";
export const info = (id: Id) => cards.find((c) => c.id === id)!;
export const isBoss = (id: Id): id is Beast =>
  id === "caldera" || id === "eclipse";
export const skill: Record<Id, string> = {
  "croc-phone": "咬住目标，打断蓄力并击退",
  "octo-umbrella": "全队开盾，将伙伴拉向场心",
  "clock-panda": "铃声震击所有对手，推开近敌",
  caldera: "引爆目标脚下，近身再受余震",
  eclipse: "日冕向外扩散，震开全场对手",
};
export const arenas: Record<Match, string> = {
  wild: "海岛切磋",
  caldera: "熔冠火山",
  eclipse: "食日星台",
};
export function tier(id: Id) {
  return id === base[0] ? "green" : id === base[2] ? "tap" : "circle";
}
export function rank(id: Id, ms: number, taps: number) {
  if (ms < 0 || ms > 1600) return 0;
  if (tier(id) === "tap") return taps >= 7 ? 3 : taps >= 4 ? 2 : taps ? 1 : 0;
  const delta = Math.abs(1050 - ms);
  return delta <= 105 ? 3 : delta <= 275 ? 2 : delta <= 455 ? 1 : 0;
}
