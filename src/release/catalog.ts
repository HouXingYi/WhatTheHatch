import {
  cards,
  recipes,
  life,
  materials,
  pairId,
  bosses,
  threshold,
} from "../content";
export type Source = keyof typeof materials;
export type Animal = keyof typeof life;
export const animals = Object.keys(life) as Animal[];
export const partners = Object.keys(materials) as Source[];
export const species = new Map(cards.map((c) => [c.id, c] as const));
export function card(id: string) {
  const entry = species.get(id);
  if (!entry) throw Error("没有这条观察记录");
  return entry;
}
export const isBoss = (id: string) => card(id).kind === "神兽";
export const parts = (id: string) => materialsOf(card(id).pair);
function materialsOf(pair: string) {
  return pair
    .split(" × ")
    .map((name) => partners.find((key) => materials[key] === name)!) as [
    Animal,
    Source,
  ];
}
export const key = (a: Animal, b: Source) => pairId(a, b);
export const labSites: Record<string, string> = {
  caldera: "熔冠火山",
  tide: "潮汐湾",
  midnight: "子夜钟楼",
  eclipse: "食日星台",
};
export const gates = bosses.map((b) => ({ ...b, count: threshold(b.gate!) }));
export const discoveries = (book: object) =>
  recipes.filter((r) => Object.prototype.hasOwnProperty.call(book, r.id))
    .length;
// Rotate through different silhouettes and both single- and double-animal recipes.
const starters = [
  "croc-phone",
  "octo-umbrella",
  "clock-panda",
  "cream-whale",
  "cat-octo",
  "bolt-rex",
  "bunny-crab",
  "cat-cloud",
  "croc-panda",
  "octo-whale",
  "crab-phone",
  "bunny-umbrella",
];
export const suggestions = [
  ...starters,
  ...recipes
    .slice()
    .sort((a, b) => ((a.slot * 29) % 77) - ((b.slot * 29) % 77))
    .map((c) => c.id)
    .filter((id) => !starters.includes(id)),
];
