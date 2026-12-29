import { geometry } from "../creatures";
import { Form } from "../p2/sculpt";
import { animateVertex } from "../p2/shader";
import { motion } from "../creatures/motion";

export const sceneVertex = animateVertex(
  motion +
    `
 if(group==40.||group==41.){
   vec2 h=vec2(0.,1.26);
   float a=group==40.?t*1.42:-.10472*floor(mod(t,60.));
   mat2 m=rot(a);
   p.xy=m*(p.xy-h)+h;n.xy=m*n.xy;
 }else if(group==42.){
   mat2 m=rot(t*1.13);
   p.xz=m*p.xz;n.xz=m*n.xz;
 }
`,
);

// Same buffer cache as the residents. Four repaired machines plus three
// residents fit without any mesh upload while the lab is running.
export const repairs = [
  ["caldera", "furnace", "#ff9750"],
  ["tide", "pump", "#48faff"],
  ["midnight", "watch", "#d6a1ff"],
  ["eclipse", "core", "#ffe664"],
] as const;
const gold = 0xffbe35,
  ink = 0x193957,
  brass = 0xcd792e,
  mint = 0x82fff3;
const { cos, sin, PI } = Math;
const axis: [number, number, number] = [0.001, 1, 0];

function core(g: Form) {
  g.ring([0, 1.26, 0], 1, 0.084, gold);
  g.group = 42;
  g.ring([0, 1.26, 0], 0.82, 0.06, mint, [0.38, 0.65, 0.66], 4);
  g.ring([0, 1.26, 0], 0.82, 0.06, gold, [-0.71, 0.54, 0.45]);
  g.group = 0;
  g.oval(0, 1.26, 0, 0.472, 0xf9882d, 0, 3);
  g.gem(0, 1.26, 0.46, 0.37, 0xfff9bd);
  for (let i = 0; i < 8; i++) {
    const angle = (i * PI) / 4;
    const x = cos(angle),
      y = 1.26 + sin(angle);
    g.oval(x, y, 0, 0.133, brass, 0, 2);
    g.oval(x, y, 0.1, 0.085, mint, 0, 4);
  }
}

function furnace(g: Form) {
  g.oval(0, 1.02, 0, [0.8, 0.69, 0.8], ink, 0, 0, 0.61);
  g.oval(0, 1, 0, [0.812, 0.37, 0.812], 0xff9734, 0, 3, 0.42);
  for (const y of [0.68, 1.32]) g.ring([0, y, 0], 0.775, 0.084, gold, axis);
  g.ring([0, 1.63, 0], 0.61, 0.112, brass, axis);
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * PI) / 7;
    g.oval(0.789 * cos(a), 1, 0.789 * sin(a), [0.08, 0.38, 0.08], ink);
    g.plume(
      0xff8723,
      0.26,
      [0.21 * cos(a), 1.49, 0.21 * sin(a)],
      [0.61 * cos(a), 1.75, 0.61 * sin(a)],
      [0, 1.95, 0],
      [0.19 * cos(a), 2.17 + 0.174 * cos(a * 3), 0.19 * sin(a)],
      3,
      1,
    );
  }
}

function pump(g: Form) {
  g.ring([0, 1.26, 0], 0.97, 0.087, ink);
  g.ring([0, 1.26, 0.06], 0.957, 0.047, mint, undefined, 4);
  g.group = 40;
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    g.tube(
      i % 2 ? 0x24a5dc : 0x31e6d6,
      [
        [0.12 * cos(a), 1.26 + 0.12 * sin(a), 0, 0.104],
        [0.53 * cos(a + 0.4), 1.26 + 0.53 * sin(a + 0.4), 0.16, 0.188],
        [0.86 * cos(a), 1.26 + 0.86 * sin(a), 0, 0.09],
      ],
      2,
    );
    g.oval(0.97 * cos(a), 1.26 + 0.97 * sin(a), 0, 0.093, gold, 0, 2);
  }
  g.oval(0, 1.26, 0.13, 0.225, gold, 0, 2);
  g.gem(0, 1.26, 0.336, 0.164, 0xfffbcb);
}

function watch(g: Form) {
  g.oval(0, 1.26, 0, [0.93, 0.93, 0.246], 0x483172, 0, 5, 0.54);
  g.ring([0, 1.26, 0.21], 0.911, 0.1, gold);
  for (let i = 0; i < 12; i++) {
    const angle = (i * PI) / 6;
    g.oval(
      0.715 * cos(angle),
      1.26 + 0.715 * sin(angle),
      0.235,
      i % 3 ? 0.049 : 0.078,
      0xffedb2,
      0,
      4,
    );
  }
  for (const d of [-1, 1])
    g.oval(d * 0.67, 2.06, 0, [0.352, 0.202, 0.28], 0xa68bff, -d * 0.65, 2);
  g.line(0xfff7dd, 0.068, [0, 1.26, 0.29], [0.42, 1.1, 0.29]);
  g.group = 41;
  g.line(0xfff7dd, 0.068, [0, 1.81, 0.29], [0, 1.26, 0.29]);
  g.oval(0, 1.26, 0.33, 0.13, gold, 0, 2);
}

const fittings = new Map<string, (g: Form) => void>([
  ["core", core],
  ["pump", pump],
  ["watch", watch],
  ["furnace", furnace],
]);

export function sceneGeometry(id: string, star = 1, low = false) {
  const prop = fittings.get(id);
  if (prop) {
    const g = new Form(true);
    prop(g);
    return g.finish();
  }
  if (!id.startsWith("shade:")) return geometry(id, star, low);
  // Reuse the species mesh and rig so the silhouette has the exact profile
  // and star accessories that will emerge. Replace only paint and finish.
  const model = geometry(id.slice(6), star, true);
  const v = model.vertices;
  for (let i = 0; i < v.length; i += 11) {
    v[i + 6] = 0.08;
    v[i + 7] = 0.061;
    v[i + 8] = 0.195;
    v[i + 9] = 1;
  }
  return model;
}
