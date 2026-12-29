export const marks = ["未评", "保留", "再打磨", "重想"];
export type Entry = { vote: number; note: string };
export type Records = Record<string, Entry>;
export const storageKey = "wth.art-review.p1.1";
export function unpack(raw: string, ids: string[]): Records {
  const value = JSON.parse(raw);
  if (
    value?.version !== 1 ||
    !value.records ||
    Array.isArray(value.records) ||
    typeof value.records !== "object"
  )
    throw Error("版本不匹配");
  const valid: Records = {};
  for (const [id, entry] of Object.entries(value.records)) {
    const data = entry as Entry;
    if (
      !ids.includes(id) ||
      !Number.isInteger(data?.vote) ||
      !marks[data.vote] ||
      typeof data.note !== "string" ||
      data.note.length > 500
    )
      throw Error("记录格式错误");
    valid[id] = { vote: data.vote, note: data.note };
  }
  return valid;
}
