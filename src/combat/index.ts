import { createSession as legacySession } from "./runtime.js";
import { createSession } from "./battle.js";
import { cardFor } from "./roster";
import { labels } from "./profiles";
import { validRecording } from "./input";
import type { Input } from "./input";
export type { Input } from "./input";
export { validRecording } from "./input";
export type Position = [number, number];
export interface BattleConfig {
  team: string[];
  stars: Record<string, number>;
  boss?: string;
  seed: number;
  foes?: string[];
  positions?: Position[];
  first?: boolean;
}
export type FieldEvent = { tick: number; i: number } & (
  | { type: "begin" | "pulse" }
  | { type: "shot" | "fire"; g: number }
);
export type BattleRecord = { config: BattleConfig; foes: string[] } & (
  | { version: 1; events: Input[] }
  | { version: 2; events: FieldEvent[] }
);
export interface BattleReport {
  won: boolean;
  draw: boolean;
  record: BattleRecord;
  seconds: number;
  knockouts: number;
  ringOuts: number;
  grades: number[];
  highlight?: string;
  tip?: string;
  contributions?: {
    id: string;
    casts: number;
    damage: number;
    healing: number;
    assists: number;
    lures?: number;
    hugs?: number;
    boosts?: number;
    blocked?: number;
    ringOuts: number;
    knockouts: number;
  }[];
}
export interface Hooks {
  finish: (report: BattleReport) => void;
  exit: () => void;
  sound: (name: string) => void;
  muted?: () => boolean;
  toggleMute?: () => void;
  reduceMotion?: () => boolean;
  lineup?: (team: string[], positions: Position[]) => void;
}
export interface Combat {
  open: (config: BattleConfig) => void;
  replay: (record: BattleRecord) => void;
  close: () => void;
  preview: (id: string, star?: number, stars?: Record<string, number>) => void;
}
export function skillInfo(id: string): {
  kind: string;
  description: string;
  role: string;
} {
  const c = cardFor(id);
  return { kind: labels[c.kind], description: c.effect, role: c.role };
}
export function createCombat(host: HTMLElement, hooks: Hooks): Combat {
  // A saved V1 result can still play back through its original fixed-step rules.
  // Never initialise that engine or its canvases during a new match.
  let live: Combat | undefined, old: Combat | undefined;
  function current() {
    return (live ??= createSession(host, hooks));
  }
  return {
    open(config) {
      current().open(config);
    },
    preview(id, star, stars) {
      current().preview(id, star, stars);
    },
    replay(record) {
      if (!validRecording(record)) return hooks.exit();
      if (record.version === 2) return current().replay(record);
      if (!old) {
        const archive = document.createElement("div");
        host.appendChild(archive);
        old = legacySession(archive, hooks);
      }
      old.replay(record);
    },
    close() {
      old?.close();
      live?.close();
    },
  };
}
