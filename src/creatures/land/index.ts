import type { Form } from "../../p2/sculpt";
import { Kit } from "./kit";
import { rex, rexColors } from "./rex";
import { crab, crabColors } from "./crab";
import { cat, catColors } from "./cat";
import { rabbit, rabbitColors } from "./rabbit";

function family(slot: number) {
  if (slot < 31 || [67, 71, 72, 73].includes(slot)) return rex;
  if (slot < 37 || [68, 74, 75].includes(slot)) return cat;
  if (slot < 43 || slot === 69 || slot === 76) return crab;
  return rabbit;
}

// Radians, yaw then pitch. Keep the defining prop in profile or face-on.
const poses: Partial<Record<number, [number, number]>> = {
  25: [-0.433, 0.122],
  26: [-0.568, 0.122],
  27: [-0.433, 0.122],
  29: [-1.059, 0.122],
  33: [-0.195, 0.067],
  37: [-0.591, 0.129],
  40: [-0.416, 0.131],
  41: [-0.341, 0.067],
};
export function landView(slot: number): [number, number] {
  const pose = poses[slot];
  if (pose) return [...pose];
  if (family(slot) === rex) return [-0.812, 0.122];
  if ([45, 47, 75].includes(slot)) return [-1.044, 0.093];
  return [-0.392, 0.067];
}

export function land(g: Form, slot: number, star: number): void {
  const build = family(slot);
  const colors =
    build === rex
      ? rexColors
      : build === cat
        ? catColors
        : build === crab
          ? crabColors
          : rabbitColors;
  const previous = g.group;
  build(new Kit(g, slot, star, ...colors(slot)));
  g.group = previous;
}
