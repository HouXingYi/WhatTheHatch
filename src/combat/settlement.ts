import type { BattleConfig, BattleReport, FieldEvent } from "./index";
import type { Fighter } from "./roster";

interface Participant {
  card: Fighter;
  dead: boolean;
  reason: string;
  side: number;
  uses: number;
  healed: number;
  lures: number;
  hugs: number;
  boosts: number;
  blocked: number;
  damage: number;
  finisher?: Participant;
}

export function settleMatch(
  config: BattleConfig,
  foes: string[],
  events: FieldEvent[],
  w: { pets: Participant[]; win: number; t: number },
): BattleReport {
  const opponents = w.pets.filter((p) => p.side && p.dead);
  const won = w.win === 0,
    draw = w.win === 2;
  const contributions = w.pets.slice(0, 3).map((p) => {
    const finished = opponents.filter((enemy) => enemy.finisher === p);
    return {
      id: p.card.id,
      casts: p.uses,
      lures: p.lures,
      hugs: p.hugs,
      boosts: p.boosts,
      blocked: Math.round(p.blocked),
      damage: Math.round(p.damage),
      healing: Math.round(p.healed),
      assists: p.hugs + p.lures + p.boosts + Number(p.blocked > 0),
      knockouts: finished.filter((other) => other.reason === "hp").length,
      ringOuts: finished.filter((other) => other.reason === "out").length,
    };
  });
  const plays = w.pets
    .slice(0, 3)
    .map((p, i) => {
      const result = contributions[i];
      const actions = [
        [result.ringOuts * 100, "送 " + result.ringOuts + " 只对手出界"],
        [result.knockouts * 90, "耗尽 " + result.knockouts + " 只对手的体力"],
        [p.healed * 2.5, "给队伍补回 " + result.healing + " 点体力"],
        [p.hugs * 66, "接住伙伴 " + p.hugs + " 次"],
        [p.lures * 37, "引来 " + p.lures + " 次冲撞"],
        [p.boosts * 48, "帮伙伴加速 " + p.boosts + " 次"],
        [p.blocked * 2.6, "挡下 " + Math.round(p.blocked) + " 点伤害"],
        [result.damage * 0.48, "打出 " + result.damage + " 点伤害"],
      ] as [number, string][];
      const [score, line] = actions.sort((a, b) => b[0] - a[0])[0];
      return { score, line: p.card.name + " · " + line };
    })
    .sort((a, b) => b.score - a.score);
  const exits = w.pets.slice(0, 3).filter((p) => p.reason === "out").length;
  const tip = won
    ? "打开图鉴，试试新伙伴的大招。"
    : exits >= 2
      ? "两只以上滑出了边界。试试站稳更高的伙伴，或者带上会接人的帮手。"
      : config.boss
        ? "留意脚下预警。神兽被抓后会短暂稳住，试试用冲撞把它顶出界。"
        : "看看伙伴的出手时机，换一只擅长推远对手的帮手试试。";
  return {
    won,
    draw,
    seconds: w.t,
    contributions,
    highlight: plays[0].score ? plays[0].line : undefined,
    tip,
    knockouts: opponents.filter((p) => p.reason === "hp").length,
    ringOuts: opponents.filter((p) => p.reason === "out").length,
    grades: events.reduce<number[]>((r, e) => {
      if (e.type === "fire") r.push(e.g);
      return r;
    }, []),
    record: { config, version: 2, foes, events },
  };
}
