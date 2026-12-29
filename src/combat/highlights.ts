import { BATTLE, distance, origin } from "./engine";
import type { Activation } from "./input";
import { species } from "./profiles";
import type { Emit, Unit, World } from "./types";

interface Moment {
  at: number;
  priority: number;
  label: string;
  line: string;
}
const name = (p: Unit) => species(p.form).name;
const inward = (p: Unit) => p.x * p.vx + p.y * p.vy < 0;

// Read only the effects of resolved moves. Locking on, charging and pressing a
// button alone never count as a rescue, interrupt or elimination.
export function createHighlights(w: World) {
  const allies = w.pets.slice(0, 3);
  const foes = w.pets.slice(3);
  const rescues = new Map<Unit, { hero: Unit; at: number; rim: number }>();
  const onIce = new Map<Unit, number>();
  const previousHit = new Map<Unit, { hero: Unit; at: number }>();
  const boosted = new Set<Unit>();
  let best: Moment | undefined;
  let recent: Moment | undefined;
  let solo: Unit | undefined;
  let firstLoss: Unit | undefined;

  function note(priority: number, label: string, detail: string) {
    const moment = {
      at: w.t,
      priority,
      label,
      line: `第 ${Math.max(1, Math.ceil(w.t))} 秒，${detail}。`,
    };
    if (!best || priority >= best.priority) best = moment;
    if (!recent || priority > recent.priority || w.t - recent.at > 1.6)
      recent = moment;
  }

  const observe: Emit = (type, point, data) => {
    if (!("side" in point)) return;
    const unit = point as Unit;
    if (type === "cast" && !unit.side && (unit.id === 2 || unit.id === 10)) {
      for (const ally of unit.targets ?? []) {
        const rim = w.r - distance(origin, ally);
        // The engine applies the pull synchronously after this cast signal.
        if (
          ally !== unit &&
          rim < 78 &&
          ally.x * ally.vx + ally.y * ally.vy > 4500
        )
          rescues.set(ally, { hero: unit, at: w.t, rim });
      }
    }
    if (
      type === "surge" &&
      !unit.side &&
      unit.energy === 100 &&
      (data as { boost: number }).boost > 0
    )
      boosted.add(unit);
    if (type === "cast" && boosted.delete(unit) && unit.haste > 0)
      note(4, "充能接力", name(unit) + "借队友的快充接上了大招");
    if (type === "break" || type === "parry") {
      const { hero } = data as { hero: Unit };
      if (hero.side) return;
      if (type === "break") {
        note(
          6,
          "蓄力打断",
          `${name(hero)}打断了${name(unit)}的「${unit.s.skill}」`,
        );
      } else if (!unit.side && hero.savedSkill === 1)
        note(
          5,
          "挡下大招",
          `${name(hero)}替${hero === unit ? "自己" : name(unit)}挡下大招`,
        );
    }
    if (type === "hit" && unit.side) {
      const { src, skill } = data as { src: Unit; skill: boolean };
      if (!skill || src.side) return;
      const last = previousHit.get(unit);
      if (!unit.guard && last && last.hero !== src && w.t - last.at <= 1.6)
        note(
          5,
          "合力追击",
          name(last.hero) + "和" + name(src) + "先后击中" + name(unit),
        );
      if (!unit.guard) previousHit.set(unit, { hero: src, at: w.t });
      const ice = w.frost;
      if (
        ice &&
        !ice.side &&
        ice.until > w.t &&
        !unit.guard &&
        distance(unit, ice) < 180
      )
        onIce.set(unit, w.t);
      if (src.hits.length >= 2 && src.hits[src.hits.length - 1] === unit)
        note(
          src.hits.length === 3 ? 4 : 2,
          `一招命中 ${src.hits.length} 只`,
          `${name(src)}的「${src.s.skill}」命中 ${src.hits.length} 只对手`,
        );
    }
    if (type !== "out") return;
    if (!unit.side) {
      firstLoss ??= unit;
      const living = allies.filter((a) => !a.dead);
      if (living.length === 1 && foes.filter((a) => !a.dead).length >= 2)
        solo = living[0];
      return;
    }
    const edge = unit.reason === "edge";
    const hero = unit.last;
    if (!hero || hero.side || w.t - unit.lastTime >= 0.9) {
      note(1, "对方减员", name(unit) + (edge ? "滑出了擂台" : "被击倒"));
      return;
    }
    const finish = edge
      ? "把" + name(unit) + "撞出了擂台"
      : "击倒了" + name(unit);
    note(3, edge ? "撞出擂台" : "击倒对手", name(hero) + finish);
    if (!hero.dead && hero.hp <= hero.s.hp * 0.25)
      note(
        7,
        "残血反击",
        `${name(hero)}仅剩 ${Math.ceil(hero.hp)} 点血，仍${finish}`,
      );
    if (unit.finisher !== hero || !hero.kills.includes(unit)) return;
    if (edge && unit.lastTime === onIce.get(unit))
      note(7, "冰面击飞", `${name(hero)}把冰面上的${name(unit)}打出了擂台`);
    if (hero.stop === unit)
      note(8, "打断追击", name(hero) + "打断蓄力后" + finish);
    const ringOuts = hero.kills.filter((foe) => foe.reason === "edge").length;
    if (ringOuts >= 2)
      note(
        10,
        ringOuts === 3 ? "一招全飞" : "双击飞",
        `${name(hero)}一招把 ${ringOuts} 只对手打出擂台`,
      );
    else if (hero.kills.length >= 2)
      note(
        9,
        hero.kills.length === 3 ? "一招清场" : "一招双响",
        `${name(hero)}一招淘汰了 ${hero.kills.length} 只对手`,
      );
  };

  function afterStep() {
    for (const [ally, { hero, at, rim }] of rescues) {
      if (ally.dead || w.t - at > 0.75) rescues.delete(ally);
      else if (inward(ally) && w.r - distance(origin, ally) >= rim + 15) {
        note(7, "极限救援", `${name(hero)}把${name(ally)}从边线拉了回来`);
        rescues.delete(ally);
      }
    }
    if (w.done && w.win === 0 && solo && !solo.dead)
      note(11, "孤身翻盘", `${name(solo)}独自面对围攻，最终赢下了这一局`);
  }

  function fired(input: Activation) {
    if (input.streak >= 2)
      note(
        2 + input.streak,
        "连续完美 × " + input.streak,
        `我方连续 ${input.streak} 招打出完美`,
      );
  }

  function lesson(actions: Activation[]) {
    if (w.win === 0) return;
    if (!actions.length)
      return "点「发动」再按提示点擂台。每只都能放两次大招。";
    const miss = actions.find((a) => !a.g);
    if (miss) {
      const advice = {
        mash: "发动后立刻连续点擂台，别等进度条走完。",
        ring: "等金圈贴上白圈再点，或看指针进入金色区域。",
        quick: "等操作条变绿再点一下，抢点会落空。",
      };
      return name(allies[miss.i]) + "的大招落空了。" + advice[miss.kind];
    }
    if (w.boss && w.t >= BATTLE.limit)
      return "神兽撑过了 40 秒。带上连续突袭的队员，尽早打出第二轮大招。";
    if (firstLoss?.reason === "edge") {
      const helper = allies.find((a) => a.id === 2 || a.id === 10);
      return (
        name(firstLoss) +
        "最先出界。" +
        (helper
          ? "滑向边线时点" + name(helper) + "回拉。"
          : "把它往场心拖一点，或带上能回拉队友的辅助。")
      );
    }
    if (firstLoss && firstLoss.uses === 0)
      return name(firstLoss) + "还没放招就被击倒了。下次头像亮起就点它。";
    if (firstLoss && firstLoss.finisher)
      return (
        name(firstLoss) +
        "被「" +
        firstLoss.finisher.s.skill +
        "」击倒。看见蓄力，试试抛投打断或开盾。"
      );
    if (w.t >= BATTLE.limit)
      return "打满 40 秒先比存活数。缩圈后留一招，把贴近边线的对手推出去。";
    if (firstLoss)
      return name(firstLoss) + "最先倒下。让重装站前排替它承受第一轮攻击。";
    return "缩圈后，优先把低血量的对手撞出擂台。";
  }

  return {
    observe,
    afterStep,
    fired,
    current: () => (recent && w.t - recent.at < 1.6 ? recent : undefined),
    report(actions: Activation[]) {
      const fallback = firstLoss
        ? `第 ${Math.ceil(firstLoss.time!)} 秒，${name(firstLoss)}${firstLoss.reason === "edge" ? "滑出擂台" : "被击倒"}，我方首次减员。`
        : w.boss
          ? "神兽撑到了最后一秒，调查时间耗尽。"
          : "打满 40 秒，按存活数和剩余血量比例结算。";
      return { highlight: best?.line ?? fallback, tip: lesson(actions) };
    },
  };
}
