export type Point = { x: number; y: number };
export interface Stats {
  role: string;
  skill: string;
  hp: number;
  speed: number;
  atk: number;
  mass: number;
  ranged: number;
  color: string;
}
export type Emit = (type: string, unit: Point, data: object) => void;
export interface Schedule {
  hold: number[];
  last: number;
  next: number;
}
export interface Charge {
  until: number;
  points: Point[];
  near: Unit;
  angle?: number;
  line?: [Point, Point];
}
export type Plan = {
  targets: Unit[];
  center: Point;
  near: Unit;
  far: Unit;
  charging?: Unit;
};
export interface World {
  mode: number;
  t: number;
  tick: number;
  r: number;
  pets: Unit[];
  queue: { at: number; fn: () => void }[];
  done: boolean;
  win: number | null;
  effect: Emit;
  level: number;
  seed: number;
  rand: () => number;
  boss?: boolean;
  frost?: Point & { side: number; until: number };
}
export interface Unit extends Point {
  form: number;
  side: number;
  id: number;
  boss: boolean;
  i: number;
  s: Stats;
  vx: number;
  vy: number;
  dx: number;
  dy: number;
  hp: number;
  stress: number;
  energy: number;
  uses: number;
  power: number;
  cd: number;
  used: boolean;
  ready: number;
  stun: number;
  ice: number;
  guard: number;
  slow: number;
  haste: number;
  air: number;
  dead: boolean;
  bot: number;
  swing: number;
  flash: number;
  count: number;
  credit: number;
  ko: number;
  damage: number;
  action: number;
  target: Unit | null;
  think: number;
  phase: number;
  savior?: Unit;
  blocked: number;
  savedSkill: number;
  contacts: number;
  hits: Unit[];
  kills: Unit[];
  time?: number;
  finisher?: Unit | null;
  lastTime: number;
  last?: Unit;
  reason?: string;
  hang: number;
  jump?: (Point & { sx: number; sy: number }) | null;
  charge?: Charge | null;
  control?: {
    start: number;
    targets: Unit[];
    center: Point;
    from: Point;
    n: number;
    last: number;
    heading?: number[];
  } | null;
  miss?: boolean;
  stop?: Unit | null;
  canceled?: boolean;
  heal: number;
  castAt?: number;
  frame?: number;
  pulls: number;
  targets?: Unit[];
  directFlash?: boolean;
}
