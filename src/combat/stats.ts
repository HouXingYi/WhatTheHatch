import { roleOf, species, profiles } from "./profiles";
import type { Stats } from "./types";
// Mechanics 0–11 and the first chief retain the V19 constants.
// 12–13 are new reactions. Captured guardians use player-scale attributes.
const SPEC: Stats[] = (
  [
    ["重装", "冲水漩涡", 157, 90, 14, 1.27, 0, "#269fed"],
    ["控制", "星际抛投", 112, 116, 12, 0.97, 1, "#905deb"],
    ["辅助", "晴天伞", 108, 111, 11, 0.98, 1, "#299fce"],
    ["突袭", "一键挂断", 169, 130, 14, 1.05, 0, "#f07c34"],
    ["重装", "温泉坐墩", 166, 83, 13, 1.22, 0, "#f28f29"],
    ["控制", "冰激凌雪崩", 153, 109, 13, 1, 0, "#269fc3"],
    ["突袭", "像素闪击", 125, 124, 12, 0.94, 0, "#ed6152"],
    ["远攻", "三球连发", 117, 105, 13, 0.95, 1, "#d65b9a"],
    ["控制", "尺钩回收", 132, 112, 14, 1.11, 0, "#d79717"],
    ["辅助", "全队快充", 114, 125, 11, 0.96, 1, "#9561db"],
    ["辅助", "圣光回流", 113, 101, 10, 1, 1, "#e79817"],
    ["远攻", "芋泥爆弹", 136, 113, 14, 0.9, 1, "#ba69ae"],
  ] as Array<[string, string, number, number, number, number, number, string]>
).map(([role, skill, hp, speed, atk, mass, ranged, color]) => ({
  role,
  skill,
  hp,
  speed,
  atk,
  mass,
  ranged,
  color,
}));

SPEC[18] = {
  role: "神兽",
  skill: "焰冠喷发",
  hp: 163,
  speed: 106,
  atk: 15,
  mass: 1.29,
  ranged: 0,
  color: "#ff6332",
};
SPEC[12] = {
  role: "重装",
  skill: "蓬松反击",
  hp: 149,
  speed: 105,
  atk: 13,
  mass: 1.19,
  ranged: 0,
  color: "#d89325",
};
SPEC[13] = {
  role: "突袭",
  skill: "旱地冲浪",
  hp: 154,
  speed: 112,
  atk: 13,
  mass: 1.15,
  ranged: 0,
  color: "#1373e4",
};
const chiefSpec = { ...SPEC[18], hp: 425, speed: 104, atk: 24, mass: 3.05 };
SPEC[19] = {
  ...SPEC[18],
  skill: "回头浪",
  hp: 158,
  speed: 111,
  atk: 15,
  mass: 1.28,
  color: "#1fcfc2",
};
SPEC[20] = {
  ...SPEC[18],
  skill: "昨日回声",
  hp: 152,
  speed: 117,
  atk: 15,
  mass: 1.21,
  color: "#ac67da",
};
SPEC[21] = {
  ...SPEC[18],
  skill: "日冕归零",
  hp: 164,
  speed: 101,
  atk: 16,
  mass: 1.37,
  color: "#ffb823",
};
const chiefs: Record<number, Stats> = {
  18: chiefSpec,
  19: { ...SPEC[19], hp: 486, speed: 108, atk: 24, mass: 3.05 },
  20: { ...SPEC[20], hp: 441, speed: 117, atk: 23, mass: 3.08 },
  21: { ...SPEC[21], hp: 468, speed: 113, atk: 24, mass: 3.14 },
};
// Neutral trade-off: heavier silhouettes are slower. Stars never affect stats.
function attributes(form: number, boss: boolean) {
  const action = roleOf(form),
    base = SPEC[action];
  if (boss) return chiefs[action];
  if (form < 100) return base;
  const card = species(form),
    [, offset, color] = profiles[card.id];
  return {
    ...base,
    skill: card.move,
    color,
    speed: base.speed + offset * 1.55,
    hp: base.hp - offset * 1.5,
    mass: base.mass - offset * 0.012,
  };
}

export { attributes, SPEC };
