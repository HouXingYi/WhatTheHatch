import { createSession, description } from "./runtime.js";
import type { Input } from "./input";
export type { Input } from "./input";
export { validRecording } from "./input";
export type Position = [number, number];
export interface BattleConfig {
  team: string[];
  stars: Record<string, number>;
  boss?: string;
  seed: number;
  positions?: Position[];
  first?: boolean;
}
export interface BattleRecord {
  version: 1;
  config: BattleConfig;
  foes: string[];
  events: Input[];
}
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
  preview: (id: string, star?: number) => void;
}
export function skillInfo(id: string): {
  kind: string;
  description: string;
  role: string;
} {
  return description(id);
}
export function createCombat(host: HTMLElement, hooks: Hooks): Combat {
  return createSession(host, hooks);
}
