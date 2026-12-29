import type { Channel, Save, StoragePort } from "./progress";
export type Mixer = {
  muted: boolean;
  enabled: Save["audio"];
  levels: Record<Channel, number>;
};
const key = "whatthehatch.mixer.v1";
export const silent = (m: Mixer) =>
  m.muted ||
  !(Object.keys(m.enabled) as Channel[]).some(
    (c) => m.enabled[c] && m.levels[c] > 0,
  );
export function toggle(m: Mixer) {
  m.muted = !silent(m);
  if (silent(m) && !m.muted)
    for (const c of Object.keys(m.enabled) as Channel[]) {
      m.enabled[c] = true;
      if (!m.levels[c]) m.levels[c] = 75;
    }
}
// An independent write queue lets a battle finish while a host volume write is pending.
export async function mixer(
  port: StoragePort,
  legacy: Save["audio"],
  warn: () => void,
) {
  const settings: Mixer = {
    muted: false,
    enabled: { ...legacy },
    levels: { score: 65, ambient: 48, sfx: 82, voices: 78 },
  };
  try {
    const raw = await port.read(key);
    if (raw) {
      const data: Mixer = JSON.parse(raw);
      if (typeof data.muted === "boolean") settings.muted = data.muted;
      for (const k of Object.keys(settings.enabled) as Channel[]) {
        if (typeof data.enabled?.[k] === "boolean")
          settings.enabled[k] = data.enabled[k];
        const value = data.levels?.[k];
        if (Number.isInteger(value) && value >= 0 && value <= 100)
          settings.levels[k] = value;
      }
    }
  } catch {
    warn();
  }
  let queued = Promise.resolve(),
    latest = "";
  return {
    settings,
    persist() {
      const data = (latest = JSON.stringify(settings));
      queued = queued
        .then(async () => {
          if (latest === data) await port.write(key, data);
        })
        .catch(warn);
    },
  };
}
