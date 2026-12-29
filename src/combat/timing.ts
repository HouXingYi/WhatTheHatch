import type { Kind } from "./profiles";
// Each row gives the minimum mash count or maximum timing error per tier.
// Milliseconds for timing windows. The second attempt is per character.
const gradeNames = ["落空", "擦中", "命中", "强击", "完美"];
const powers = [0, 0.4, 0.75, 1.1, 1.5];
export const mashWindow = [2400, 2300];
const tiers = [
  {
    mash: [1, 5, 9, 12],
    ring: [480, 300, 175, 95],
    quick: [800, 510, 350, 240],
  },
  {
    mash: [1, 6, 10, 14],
    ring: [400, 250, 140, 75],
    quick: [670, 435, 295, 205],
  },
];
function rankFor(kind: Kind, value: number, level: number) {
  const cut = tiers[level][kind];
  if (kind !== "mash" && value < 0) return 0;
  for (let i = 3; i >= 0; i--)
    if (kind === "mash" ? value >= cut[i] : value <= cut[i]) return i + 1;
  return 0;
}
function timing(kind: Kind, level: number, sample: number) {
  const target =
    kind === "quick"
      ? 900 + Math.floor(1100 * sample)
      : kind === "ring"
        ? 1550 + Math.floor(680 * sample)
        : 0;
  const limit =
    kind === "mash" ? mashWindow[level] : target + tiers[level][kind][0];
  return { target, limit };
}

export { rankFor, timing, tiers, powers, gradeNames };
