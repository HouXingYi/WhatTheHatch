import type { StoragePort } from "../release/progress";
import type { Mixer } from "../release/mixer";

export interface PixelBudget {
  readonly adaptive: boolean;
  sample(seconds: number): boolean;
  scale(width: number, height: number): number;
}
export interface MusicLoop {
  stop(): void;
  sync?(): void;
  resume?(): void;
  pause?(): void;
}

export type StreamMusic = (params: {
  context: AudioContext;
  path: string;
  gain: number;
  output: GainNode;
  channel: "score" | "ambient";
  mixer: Mixer;
  fade: (node: GainNode, value: number, seconds: number) => void;
}) => MusicLoop;

export type Platform = {
  port: StoragePort;
  checkNickname?: (name: string) => Promise<boolean>;
  saveImage?: (image: string, filename: string) => void;
  streamMusic?: StreamMusic;
  share?: (image: string) => Promise<unknown>;
  reward?: () => Promise<unknown>;
};
