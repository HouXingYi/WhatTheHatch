import { all, cardFor } from "./roster";
const starter = ["cloud-rex", "cream-octo", "bolt-cat"];
export function encounter(seed: number, first: boolean, boss?: string) {
  if (boss) return [boss];
  if (first) return starter.slice();
  return sampleTeam(
    all.filter((c) => !c.gate).map((c) => c.id),
    seed,
  );
}
// Draw without replacement, never reroll the opponent while comparing allies.
export function sampleTeam(pool: string[], seed: number) {
  const choices = pool.slice(),
    selected: string[] = [];
  while (choices.length && selected.length < 3) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const i = Math.floor(choices.length * (seed / 4294967296));
    const id = choices.splice(i, 1)[0];
    if (cardFor(id).gate && selected.some((k) => cardFor(k).gate)) continue;
    selected.push(id);
  }
  return selected;
}
