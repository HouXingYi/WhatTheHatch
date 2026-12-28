import type { Form } from "../../p2/sculpt";
import {
  Studio,
  deep,
  snow,
  amber,
  strawberry,
  sky,
  gold,
  cream,
} from "./studio";
import { croc } from "./croc";
import { octo } from "./tentacles";
import { whale } from "./whale";
import { panda } from "./panda";
import { hybrid } from "./hybrid";
import { crab } from "./shell";

type Design = [
  draw: (a: Studio) => void,
  yaw: number,
  pitch: number,
  body: number,
  accent: number,
  trim?: number,
];
const designs: Record<number, Design> = {
  2: [croc, -0.861, 0.126, 0x25c5a9, 0x158e79, 0xdbed49],
  3: [croc, -0.696, 0.081, 0xf9483d, 0xb33336],
  4: [croc, -0.711, 0.213, 0xff8c9e, 0xcf4259],
  5: [croc, -0.861, 0.134, 0x473550, 0xfdea20, 0xffdb16],
  6: [croc, -0.703, 0.13, 0x659ef3, 0xc8eaff, sky],
  7: [octo, -0.221, 0.103, 0xf66961, 0x991e37],
  9: [octo, -0.113, 0.064, 0xc38af3, 0x8249ad],
  10: [octo, -0.23, 0.125, 0xb275e0, 0x71399e],
  11: [octo, -0.097, 0.169, 0xffd724, 0xff9412],
  12: [octo, -0.174, 0.096, snow, 0x7473e5, sky],
  13: [whale, -0.608, 0.153, 0x4d5395, 0x8270d8],
  14: [whale, -0.69, 0.071, 0x319aff, 0x1c66c9],
  15: [whale, -1.08, 0.154, 0x65579d, 0x3a3777],
  16: [whale, -0.971, 0.137, 0x83f7bc, 0x924632],
  17: [whale, -0.93, 0.139, 0x363683, 0x777de6, 0xffd311],
  18: [whale, -0.854, 0.049, 0x73b9ff, 0xdcefff, sky],
  19: [panda, -0.289, 0.073, snow, deep, sky],
  20: [panda, -0.263, 0.039, snow, deep, amber],
  22: [panda, -0.197, 0.136, 0xffecd4, 0x783836],
  23: [panda, -0.331, 0.098, snow, deep, gold],
  24: [panda, -0.291, 0.053, snow, 0x50436d, sky],
  49: [hybrid, 0.648, 0.12, 0x91ba32, 0x587134],
  50: [whale, 0.891, 0.14, 0x4f72c9, 0x8fc439],
  51: [panda, 0.271, 0.097, 0x9eb93a, 0x496c25],
  52: [hybrid, -0.827, 0.097, 0xf34339, 0x9f2630],
  53: [hybrid, -0.833, 0.208, 0xffb542, 0xab4420],
  54: [crab, 0.704, 0.074, 0x8db72e, 0x536d20],
  55: [hybrid, -0.697, 0.199, 0xa8d744, 0x4f9018],
  56: [whale, -0.928, 0.128, 0x865bd6, 0xc8b7ff],
  57: [hybrid, -0.222, 0.135, snow, deep],
  58: [hybrid, 0.391, 0.159, 0xf75657, 0xaa3042],
  59: [hybrid, 0.294, 0.171, 0xffad3a, 0xb64521],
  60: [crab, -0.431, 0.162, 0x8b49c8, 0x572d71],
  61: [hybrid, -0.559, 0.091, 0xff829e, strawberry],
  62: [whale, -0.599, 0.118, 0x47466e, 0x282243],
  63: [whale, -1.024, 0.126, 0x5065ae, 0x94c8ff],
  64: [whale, -0.728, 0.214, 0x4261b3, cream],
  65: [crab, -0.632, 0.122, 0x4468c7, 0x223c93],
  66: [whale, -0.745, 0.097, 0x8ebffc, 0xffdfda],
};
export function aqua(g: Form, slot: number, star: number) {
  const [draw, , , body, shade, trim] = designs[slot];
  draw(new Studio(g, slot, star, body, shade, trim));
}
export function aquaView(slot: number): [number, number] {
  const [, yaw, pitch] = designs[slot];
  return [yaw, pitch];
}
