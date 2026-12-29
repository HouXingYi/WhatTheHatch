import { cards } from "../content";

// V19 mechanism numbers remain stable. "form" is a local combat handle only.
// Records, team membership, art references and balances use the species id.
export const profiles: Record<string, [number, number, string]> = {
  "croc-phone": [3, 0, "#5bb538"],
  "croc-umbrella": [2, 1, "#0daf99"],
  "clock-croc": [3, -1, "#ec9f32"],
  "cream-croc": [8, 0, "#e6538b"],
  "bolt-croc": [7, 2, "#f0a824"],
  "cloud-croc": [11, -2, "#429fe2"],
  "octo-phone": [6, 0, "#f07642"],
  "octo-umbrella": [2, 0, "#299fce"],
  "clock-octo": [9, 2, "#e5a146"],
  "cream-octo": [11, 0, "#ba69ae"],
  "bolt-octo": [7, -2, "#7455c0"],
  "cloud-octo": [0, -1, "#4a92e4"],
  "phone-whale": [1, -2, "#1b99ce"],
  "umbrella-whale": [10, -1, "#038dca"],
  "clock-whale": [0, -2, "#f7ab39"],
  "cream-whale": [5, -1, "#59c5ba"],
  "bolt-whale": [1, -1, "#605cdf"],
  "cloud-whale": [10, -2, "#2ec8db"],
  "panda-phone": [7, -1, "#c1619f"],
  "panda-umbrella": [4, -2, "#ffa547"],
  "clock-panda": [0, 0, "#f6a13f"],
  "cream-panda": [2, -2, "#bb638a"],
  "bolt-panda": [12, -1, "#d89325"],
  "cloud-panda": [11, 1, "#6467b5"],
  "phone-rex": [6, 1, "#ea412c"],
  "rex-umbrella": [1, 0, "#ff842e"],
  "clock-rex": [0, 1, "#df6920"],
  "cream-rex": [5, 0, "#269fc3"],
  "bolt-rex": [3, 1, "#fc9b1a"],
  "cloud-rex": [4, 0, "#f28f29"],
  "cat-phone": [9, 1, "#fa8829"],
  "cat-umbrella": [7, 1, "#ed9963"],
  "cat-clock": [0, 2, "#e17450"],
  "cat-cream": [0, 3, "#e45494"],
  "bolt-cat": [8, 2, "#cd8024"],
  "cat-cloud": [6, 2, "#468bdd"],
  "crab-phone": [3, -2, "#ee4a5c"],
  "crab-umbrella": [1, -3, "#18baaf"],
  "clock-crab": [9, -1, "#f8a745"],
  "crab-cream": [11, -1, "#ee6785"],
  "bolt-crab": [7, 0, "#ee593a"],
  "cloud-crab": [8, -2, "#007cad"],
  "bunny-phone": [3, 3, "#dc58ad"],
  "bunny-umbrella": [4, 3, "#4aaddd"],
  "bunny-clock": [6, 3, "#de855c"],
  "bunny-cream": [5, 1, "#db807c"],
  "bolt-bunny": [6, 4, "#dcaa0b"],
  "bunny-cloud": [10, 3, "#ab81d2"],
  "croc-octo": [0, -3, "#097a82"],
  "croc-whale": [4, -3, "#1384c9"],
  "croc-panda": [6, -1, "#318454"],
  "croc-rex": [4, -4, "#669620"],
  "cat-croc": [3, 2, "#57ac1c"],
  "crab-croc": [1, -4, "#f05d47"],
  "bunny-croc": [4, 1, "#9bab41"],
  "octo-whale": [5, -2, "#7457b7"],
  "octo-panda": [10, 0, "#7f5183"],
  "octo-rex": [1, 1, "#ca3b74"],
  "cat-octo": [8, 1, "#ed6244"],
  "crab-octo": [1, 2, "#e55f38"],
  "bunny-octo": [8, 3, "#d35a9a"],
  "panda-whale": [7, -3, "#1ba8ca"],
  "rex-whale": [13, -4, "#1373e4"],
  "cat-whale": [9, 0, "#5474a7"],
  "crab-whale": [7, -4, "#ee6646"],
  "bunny-whale": [4, 2, "#6693fe"],
  "panda-rex": [3, -3, "#588346"],
  "cat-panda": [2, 2, "#fc7333"],
  "crab-panda": [10, -3, "#ca5051"],
  "bunny-panda": [2, 3, "#91547f"],
  "cat-rex": [0, 4, "#f78c1c"],
  "crab-rex": [6, -2, "#d93843"],
  "bunny-rex": [4, -1, "#79bb48"],
  "cat-crab": [9, -2, "#d26833"],
  "bunny-cat": [6, 5, "#f5941b"],
  "bunny-crab": [8, -1, "#ed604d"],
  caldera: [18, 0, "#ff6332"],
  tide: [19, 0, "#12b9c5"],
  midnight: [20, 0, "#975bfc"],
  eclipse: [21, 0, "#ffb813"],
};
export const forms = cards.map((card, index) => ({
  ...card,
  handle: index + 100,
}));
export const formById = (id: string) => {
  const form = forms.find((card) => card.id === id);
  if (!form) throw new Error("未注册的战斗物种");
  return form.handle;
};
export function species(handle: number) {
  return forms[handle - 100];
}
export function roleOf(handle: number): number {
  // The old demo form aliases are kept only for baseline comparisons.
  if (handle < 100) return [4, 0, 8, 1, 6, 2][handle - 12] ?? handle;
  return profiles[species(handle).id][0];
}
export const labels = { quick: "变绿点", ring: "圈重合", mash: "连续点" };
export type Kind = keyof typeof labels;
export const inputs: Record<number, Kind> = {
  0: "mash",
  1: "quick",
  2: "quick",
  3: "quick",
  4: "ring",
  5: "ring",
  6: "mash",
  7: "ring",
  8: "ring",
  9: "mash",
  10: "quick",
  11: "ring",
  12: "quick",
  13: "mash",
  18: "ring",
  19: "mash",
  20: "quick",
  21: "ring",
};
export const kindOf = (id: number): Kind =>
  species(id)?.id === "octo-umbrella" ? "ring" : inputs[roleOf(id)];
export const advice: Record<number, [string, string]> = {
  0: ["卷入近处对手，再用冲击波震开。", "等多个对手聚到身边再出手。"],
  1: ["抓起对手抛向外侧，优先打断蓄力。", "看见红色蓄力条立刻发动。"],
  2: ["全队回血并开盾，反弹冲击、拉回滑向边线的队友。", "等对方放大招前开盾。"],
  3: ["猛咬最近对手，眩晕 1.6 秒。", "瞄准靠近边线的对手。"],
  4: [
    "跳到敌群最密处，落地将他们震开。",
    "锁定时确定落点，对手离开后可能打空。",
  ],
  5: ["在近敌前方铺开冰面，敌方减速、滑得更远。", "冰面持续 3 秒，配合击退。"],
  6: ["连续突袭血量最低的对手，最后一下击飞。", "每次连点都能直接造成伤害。"],
  7: ["向每个对手各发射一枚弹力球。", "对方人数多时收益最高。"],
  8: ["把最远对手拖过身边，甩到背后。", "背对边线时效果最好。"],
  9: ["全队加速并提高普攻频率，同时补充能量。", "队友用过一招后再发动。"],
  10: ["治疗并把队友拉回场心方向，降低失衡。", "队友靠近边缘时用。"],
  11: ["依次轰炸对手脚下，黏住附近的敌人。", "对手越密集，越容易被重复命中。"],
  12: [
    "蓬起绒毛，弹开撞上身体的对手，能抵挡来袭的重击。",
    "等对手接近再反击，贴身命中时击退最远。",
  ],
  13: [
    "朝锁定方向冲浪，连点向前推进并撞飞沿途对手。",
    "冲刺不会自动刹车，背靠边线朝内冲更安全。",
  ],
  18: [
    "引爆一个锁定点，身边的敌人也会受到余震。",
    "首领能同时锁三个点。抛投可打断。",
  ],
  19: [
    "先退潮把敌人拉近，再用涨潮向外推。",
    "两次浪之间开盾，或在近身时用重击。",
  ],
  20: [
    "沿锁定路线扑击，第二声钟响时原路再扫。",
    "金色残影是下一次的路径。尽快离开。",
  ],
  21: [
    "放出扩散日冕，震开周围敌人。",
    "首领的日冕向内收。尾星标记安全缺口，可用击退挪动圆心。",
  ],
};
// Squad order also determines the opening stagger of enemy skills. These
// teams use the same stats and energy rules as any other species combination.
export const squads = [
  {
    title: "全岛停电",
    tactic: "钩回来再咬住",
    tip: "闪电猫专钩最远的目标，霸王龙会扑咬近敌。把脆弱的队员往场心拖一点，别让它被单独钩走。",
    members: ["bolt-cat", "bolt-rex", "bolt-panda"],
  },
  {
    title: "霸王龙同好会",
    tactic: "抛投加冰面",
    tip: "一只负责抛投，一只铺冰，还有一只专咬近敌。别在冰面上硬拼，集结队员后再用范围击退。",
    members: ["rex-umbrella", "cream-rex", "bolt-rex"],
  },
  {
    title: "再睡五分钟",
    tactic: "全队加速抢攻",
    tip: "章鱼一响铃，整队都提速。看到它蓄力时，试试用抛投打断，别让熊猫趁机把大家卷到一起。",
    members: ["clock-octo", "clock-panda", "clock-croc"],
  },
  {
    title: "一团和气",
    tactic: "远处也能被钩走",
    tip: "三朵云里藏着一只专钩远处目标的螃蟹。拖动站位，让脆弱的队员离场心近一点。",
    members: ["cloud-crab", "cloud-rex", "cloud-octo"],
  },
  {
    title: "兔子急了",
    tactic: "脚下容易打滑",
    tip: "这队兔子会铺冰，还会把最远的对手钩过来。它们扎堆时用范围击退，赶在冰面出现前拉开距离。",
    members: ["bunny-octo", "bunny-cream", "bunny-phone"],
  },
].map((squad) => ({ ...squad, members: squad.members.map(formById) }));

const frontline = (n: number) => [0, 3, 4, 5].includes(roleOf(n));
export function squadFor(foes: number[]) {
  if (foes.length !== 3) return;
  const squad = squads.find(({ members }) =>
    members.every((id, i) => foes[i] === id),
  );
  if (squad) return squad;
  if (frontline(foes[1]) && frontline(foes[2]))
    return {
      title: "双前排",
      tactic: "当心近身夹击",
      tip: "两名近战队员很难推开。先削低血量，等他们靠拢再用范围击退。",
    };
}

const challengers = forms.filter((c) => !c.gate).map((c) => c.handle);
const guardians = forms.filter((c) => c.gate).map((c) => c.id);

export function opponents(
  seed: number,
  first = false,
  stars: Record<string, number> = {},
) {
  if (first) return ["cloud-rex", "cream-octo", "bolt-cat"].map(formById);
  // Mix sequential seeds without consuming the simulation's random stream.
  const roll = (Math.imul(seed ^ 0x52e760bc, 2654435761) >>> 0) / 4294967296;
  if (roll < 0.2) {
    seed ^= 0x34feed;
    const list: number[] = [];
    while (list.length < 3) {
      const choices = challengers.filter(
        (id) =>
          (!list.length || frontline(id)) &&
          !list.some((m) => roleOf(m) === roleOf(id)),
      );
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      list.push(choices[Math.floor((seed / 4294967296) * choices.length)]);
    }
    return list;
  }
  const collected = guardians.filter((id) => stars[id] > 0).length;
  const themeShare = 0.15 + 0.03 * collected;
  if (roll < 0.2 + themeShare)
    return squads[
      Math.floor(((roll - 0.2) / themeShare) * squads.length)
    ].members.slice();
  return randomOpponents(seed);
}

// Unmodified V1 random draw, also used as the control group in balance tests.
export function randomOpponents(seed: number) {
  const pool = challengers.slice();
  const list: number[] = [];
  // Keep an attacking frontline and never stack duplicate mechanisms.
  while (list.length < 3) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const n = pool.splice(Math.floor((seed / 4294967296) * pool.length), 1)[0];
    const role = roleOf(n);
    if (list.some((m) => roleOf(m) === role)) continue;
    if (!list.length && ![0, 3, 4, 6].includes(role)) continue;
    if (
      [2, 9, 10].includes(role) &&
      list.some((m) => [2, 9, 10].includes(roleOf(m)))
    )
      continue;
    list.push(n);
  }
  return list;
}
