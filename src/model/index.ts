import { Mesh, type Sculpt } from "./mesh";
import { panda } from "./panda";
import { croc } from "./croc";
import { umbrella } from "./umbrella";
export const samples: Record<
  string,
  {
    sculpt: Sculpt;
    action: string;
    yaw: number;
    pitch: number;
    styles: string[];
  }
> = {
  "clock-panda": {
    sculpt: panda,
    action: "敲醒它",
    yaw: -0.28,
    pitch: 0.09,
    styles: ["草莓闹铃", "青柠薄荷", "樱桃花钿", "极地蓝釉", "鎏金星盘"],
  },
  "croc-phone": {
    sculpt: croc,
    action: "挂断来电",
    yaw: -0.59,
    pitch: 0.31,
    styles: ["青苹果", "苏打电波", "西柚软糖", "极光机芯", "曜金龙冠"],
  },
  "octo-umbrella": {
    sculpt: umbrella,
    action: "收伞跳跃",
    yaw: -0.14,
    pitch: -0.04,
    styles: ["晴日红", "青柠水玉", "桃花蜜", "银河夜雨", "星海华盖"],
  },
};
export function sampleMesh(id: string, star: number, low = false) {
  const m = new Mesh(low);
  samples[id].sculpt(m, star);
  return m;
}
export function bake(id: string, star: number, low = false) {
  return sampleMesh(id, star, low).finish();
}
