import type { Channel, Save } from "./progress";
import { species } from "./catalog";
const notes = (n: number) => 440 * 2 ** ((n - 69) / 12);
const score = [
  [50, 57, 62, 66, 69, 73, 76, 78],
  [47, 54, 59, 62, 66, 69, 71, 74],
  [43, 50, 59, 62, 67, 69, 71, 76],
  [45, 52, 61, 64, 69, 71, 76, 79],
];
const tune = [
  4, -1, 5, 6, -1, 5, 4, -1, 3, -1, 2, 4, -1, 6, 5, 4, 5, 6, -1, 7, 6, 4, 5, -1,
  4, 3, 2, -1, 4, -1, 5, -1,
];
export function sound() {
  let c: AudioContext | undefined,
    channels: Record<Channel, GainNode>,
    scene = "lab",
    beat = 0,
    next = 0;
  const gains = { score: 0.42, ambient: 0.29, sfx: 0.61, voices: 0.51 };
  function volume(levels: Save["audio"]) {
    if (!c) return;
    for (const name of Object.keys(channels) as Channel[])
      channels[name].gain.setTargetAtTime(
        levels[name] ? gains[name] : 0,
        c.currentTime,
        0.03,
      );
  }
  function unlock(levels: Save["audio"]) {
    if (!window.AudioContext) return;
    if (!c) {
      try {
        c = new AudioContext();
      } catch {
        return;
      }
      const master = c.createDynamicsCompressor();
      master.connect(c.destination);
      channels = {
        score: c.createGain(),
        ambient: c.createGain(),
        sfx: c.createGain(),
        voices: c.createGain(),
      };
      for (const bus of Object.values(channels)) bus.connect(master);
      volume(levels);
      next = c.currentTime;
    }
    if (c.state === "suspended") void c.resume();
  }
  function tone(
    from: number,
    to: number,
    duration: number,
    amp: number,
    delay = 0,
    type: OscillatorType = "sine",
    bus: Channel = "sfx",
  ) {
    if (!c || !channels[bus]) return;
    const osc = c.createOscillator(),
      level = c.createGain(),
      when = c.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(from, when);
    osc.frequency.exponentialRampToValueAtTime(to, when + duration);
    level.gain.setValueAtTime(0.0001, when);
    level.gain.exponentialRampToValueAtTime(
      amp,
      when + Math.min(0.035, duration * 0.14),
    );
    level.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(level).connect(channels[bus]);
    osc.start(when);
    osc.stop(when + duration);
  }
  function surf(delay: number) {
    if (!c) return;
    const span = 3.74,
      rate = c.sampleRate;
    const clip = c.createBuffer(1, Math.floor(rate * span), rate),
      v = clip.getChannelData(0);
    let last = 0;
    for (let i = 0; i < v.length; i++) {
      last = 0.949 * last + 0.051 * (Math.random() * 2 - 1);
      v[i] = last * Math.sin((Math.PI * i) / v.length) ** 2 * 0.46;
    }
    const source = c.createBufferSource();
    source.buffer = clip;
    source.connect(channels.ambient);
    source.start(c.currentTime + delay);
  }
  // Clocked from AudioContext so a late frame cannot shift the next bar.
  function tick() {
    if (!c || c.state !== "running" || document.hidden) return;
    if (next < c.currentTime) next = c.currentTime + 0.02;
    const battle = scene === "fight",
      boss = scene === "boss",
      fast = battle || boss;
    while (next < c.currentTime + 0.154) {
      const delay = next - c.currentTime,
        i = beat % 8,
        octave = boss ? -5 : 0;
      const chord = score[Math.floor(beat / 8) % 4];
      const note = (key: number, d: number, a: number, delta = 0) => {
        const f = notes(chord[key] + octave + delta);
        tone(f, 1.001 * f, d, a, delay, "triangle", "score");
        tone(f * 2, f * 2, d * 0.46, a * 0.24, delay, "sine", "score");
      };
      if (!(i % 4)) note(0, 1.72, 0.136, i === 4 ? 7 : 0);
      if (i % 2 === 1)
        note([2, 3, 4, 3][(i - 1) / 2], fast ? 0.45 : 1.16, 0.059);
      const k = tune[(beat + (Math.floor(beat / 32) % 2) * 8) % 32];
      if (k > 0) note(k, fast ? 0.65 : 1.27, 0.092);
      if (fast) {
        if (i % 2 === 0) tone(141, 43, 0.275, 0.154, delay, "sine", "score");
        if (i % 4 === 2)
          tone(423, 170, 0.104, 0.056, delay, "triangle", "score");
        note(i % 2, 0.207, 0.089);
      } else if (beat % 12 === 0) surf(delay);
      next += boss ? 0.194 : battle ? 0.22 : 0.34;
      beat++;
    }
  }
  function setScene(name: string) {
    if (name !== scene) {
      scene = name;
      beat = 0;
      next = c?.currentTime || 0;
    }
  }
  function play(id: string) {
    if (!c) return;
    if (id === "miss" || id === "lose") {
      tone(271, 141, 0.42, 0.112, 0, "triangle");
      if (id === "lose") tone(191, 112, 0.58, 0.162, 0.29, "triangle");
      return;
    }
    if (id === "break" || id === "parry" || id === "tier") {
      const f = id === "break" ? 288 : id === "tier" ? 555 : 761;
      tone(f, f * 1.23, 0.18, 0.087);
      tone(f * 1.43, f * 1.75, 0.34, 0.091, 0.046);
      return;
    }
    if (id === "alarm") {
      tone(632, 537, 0.195, 0.109);
      tone(754, 661, 0.237, 0.101, 0.206);
      return;
    }
    if (id === "boom") {
      tone(123, 27, 0.46, 0.28, 0, "triangle");
      tone(84, 29, 0.6, 0.17, 0.052);
      return;
    }
    if (id === "hit" || id === "ko") {
      tone(id === "ko" ? 335 : 177, 52, 0.196, 0.171, 0, "triangle");
      return;
    }
    if (id === "cue" || id === "click") {
      tone(742, 911, 0.158, 0.116);
      return;
    }
    if (["perfect", "open", "start", "win"].includes(id)) {
      if (id === "open") tone(189, 39, 0.343, 0.218);
      [62, 66, 69, 74, 78].forEach((n, j) =>
        tone(notes(n), notes(n), 0.74, 0.115, j * 0.085),
      );
      return;
    }
    const entry = species.get(id);
    if (!entry) return;
    if (id === "caldera") {
      for (let j = 0; j < 8; j++)
        tone(98 + j * 16, 44 + j, 0.882, 0.045, j * 0.04, "sawtooth", "voices");
    } else if (entry.gate) {
      const r = id === "midnight" ? 255 : id === "tide" ? 654 : 385;
      [1, 1.5, 2, 2.5].forEach((n, j) =>
        tone(
          n * r,
          n * r * (id === "tide" ? 1.38 : 1),
          1.83,
          0.174,
          j * (id === "midnight" ? 0.23 : 0.081),
          "sine",
          "voices",
        ),
      );
    } else {
      const i = entry.slot,
        base =
          [465, 653, 263, 421, 167, 514, 373, 721][
            Math.floor((i - 1) / 6) % 8
          ] +
          (i % 6) * 31;
      for (let j = 0; j < (i % 3) + 2; j++)
        tone(
          base * (j % 2 ? 1.32 : 1),
          base * (j === 1 ? 0.772 : 1.49),
          0.202,
          0.147,
          0.099 * j,
          i % 4 ? "sine" : "triangle",
          "voices",
        );
    }
  }
  return {
    unlock,
    volume,
    tick,
    play,
    setScene,
    hide() {
      void c?.suspend();
    },
    resume() {
      if (c?.state === "suspended") void c.resume();
    },
  };
}
