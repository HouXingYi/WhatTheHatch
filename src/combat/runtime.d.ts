import type { Combat, Hooks } from "./index";
export function createSession(host: HTMLElement, hooks: Hooks): Combat;
export function description(id: string): {
  kind: string;
  description: string;
  role: string;
};
