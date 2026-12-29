import { BATTLE, DT, cast, engage, pulse } from "./engine";
import { powers } from "./timing";
import type { World } from "./types";
import type { Kind } from "./profiles";
import { forms } from "./profiles";
import type { BattleRecord } from "./index";

// Events are indexed by simulation step. Several pulses may share a tick.
// The display string accompanies a fire event but never affects damage.
type Tick = { tick: number; i: number };
export type Activation = Tick & {
  type: "fire";
  kind: Kind;
  level: number;
  g: number;
  detail: string;
  power: number;
  streak: number;
};
export type Input = Activation | (Tick & { type: "begin" | "pulse" });
// An old or truncated recording must not strand the settlement page behind the arena.
export function validRecording(record: BattleRecord) {
  if (
    (record?.version !== 1 && record?.version !== 2) ||
    !record.config ||
    !Array.isArray(record.foes) ||
    !Array.isArray(record.events)
  )
    return false;
  const {
    config: { team, seed, positions, boss, stars },
    foes,
    events,
  } = record;
  if (
    !Number.isSafeInteger(seed) ||
    !stars ||
    !Array.isArray(team) ||
    team.length !== 3 ||
    new Set(team).size !== 3
  )
    return false;
  const known = (id: string) => forms.find((form) => form.id === id);
  if (!team.every(known) || team.filter((id) => known(id)?.gate).length > 1)
    return false;
  if (
    positions &&
    (!Array.isArray(positions) ||
      positions.length !== 3 ||
      !positions.every(
        (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite),
      ))
  )
    return false;
  if (boss) {
    if (!known(boss)?.gate || foes.length !== 1 || foes[0] !== boss)
      return false;
  } else if (
    foes.length !== 3 ||
    new Set(foes).size !== 3 ||
    !foes.every((id) => known(id) && !known(id)?.gate)
  )
    return false;
  let last = 0;
  for (const e of events) {
    if (
      !e ||
      !Number.isInteger(e.tick) ||
      e.tick < last ||
      e.tick > BATTLE.limit / DT ||
      ![0, 1, 2].includes(e.i)
    )
      return false;
    if (record.version === 2) {
      if (!["begin", "pulse", "shot", "fire"].includes(e.type)) return false;
      if (
        (e.type === "shot" || e.type === "fire") &&
        (!Number.isInteger(e.g) || e.g < 0 || e.g >= powers.length)
      )
        return false;
      last = e.tick;
      continue;
    }
    if (!["begin", "pulse", "fire"].includes(e.type)) return false;
    if (
      e.type === "fire" &&
      (!Number.isInteger(e.g) ||
        e.g < 0 ||
        e.g >= powers.length ||
        !("detail" in e) ||
        typeof e.detail !== "string" ||
        !Number.isInteger(e.streak))
    )
      return false;
    last = e.tick;
  }
  return true;
}
export function applyInput(w: World, event: Input) {
  const p = w.pets[event.i];
  if (!p || p.side || p.dead || w.done || w.tick !== event.tick) return false;
  switch (event.type) {
    case "begin":
      engage(w, p);
      return true;
    case "pulse":
      pulse(w, p);
      return true;
    case "fire":
      return (
        !!p.control &&
        typeof powers[event.g] === "number" &&
        cast(w, p, null, powers[event.g])
      );
  }
}
