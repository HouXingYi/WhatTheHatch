import { cards } from "../content";
import { sampleMesh, samples } from "../model";
import { geometry as prototypes } from "../p2/renderer";
import { Form } from "../p2/sculpt";
import { deer, owl } from "./guardians";
import { aqua, aquaView } from "./aqua";
import { land, landView } from "./land";

const slots = new Map(cards.map((c) => [c.id, c.slot] as const));
export const giant = (id: string) => (slots.get(id) || 0) > 76;
const aquatic = (n: number) => n <= 24 || (n >= 49 && n <= 66);
declare const HOST: boolean;
// All stars share the same three-quarter pose for quick visual comparisons.
export function thumbnail(id: string, star = 1) {
  const path = "./art/thumb/" + id;
  if (star <= 1 || giant(id)) return path + ".webp";
  if (typeof HOST !== "undefined" && HOST) return path + ".svg#s" + star;
  return path + "-" + star + ".webp";
}
export function pose(id: string): [number, number] {
  if (samples[id]) return [samples[id].yaw, samples[id].pitch];
  switch (id) {
    case "caldera":
      return [-0.884, 0.057];
    case "eclipse":
      return [-1.083, 0.057];
    case "tide":
      return [0.781, 0.059];
    case "midnight":
      return [-0.144, 0.044];
  }
  const n = slots.get(id);
  if (!n) return [0, 0];
  return aquatic(n) ? aquaView(n) : landView(n);
}
export function geometry(id: string, star = 1, low = false) {
  if (["caldera", "eclipse", "egg", "pod"].includes(id))
    return prototypes(id, star, low);
  return creatureMesh(id, star, low).finish();
}
export function creatureMesh(id: string, star: number, low = false) {
  if (samples[id]) return sampleMesh(id, star, low);
  const n = slots.get(id);
  if (!n) throw Error("未登记造型 " + id);
  const g = new Form(low);
  if (id === "tide") deer(g);
  else if (id === "midnight") owl(g);
  else if (aquatic(n)) aqua(g, n, star);
  else land(g, n, star);
  return g;
}
