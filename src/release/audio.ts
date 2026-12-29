import { performSignature } from "./skillSounds";
import lagoon from "../../assets/sound/lagoon.mp3";
import giant from "../../assets/sound/giant.mp3";
import rally from "../../assets/sound/rally.mp3";
import shore from "../../assets/sound/shore.mp3";
import foley from "../../assets/sound/foley.mp3";
import crack from "../../assets/sound/crack.mp3";
import cries from "../../assets/sound/cries.mp3";
import fanfare from "../../assets/sound/fanfare.mp3";
import { parts, species, type Animal } from "./catalog";
import type { Channel } from "./progress";
import { silent, type Mixer } from "./mixer";
declare const HOST: boolean;

const clips = {
  lab: lagoon,
  boss: giant,
  fight: rally,
  shore,
  foley,
  crack,
  cries,
  fanfare,
};
type Clip = keyof typeof clips;
type Scene = "lab" | "boss" | "fight";
const call: Record<Animal, [number, number]> = {
  croc: [0.018, 0.39],
  octo: [2.02, 0.99],
  whale: [4.015, 0.935],
  panda: [6, 0.38],
  bunny: [8.01, 0.83],
  rex: [10, 0.61],
  cat: [12.29, 0.37],
  crab: [14.17, 0.77],
};
const motifs: Record<string, number[]> = {
  caldera: [38, 45, 50, 53],
  midnight: [69, 62, 68, 57],
  tide: [64, 71, 74, 78],
  eclipse: [48, 55, 60, 64, 67, 72],
};
const weight = (id = "") =>
  motifs[id]
    ? 0.69
    : /whale|rex/.test(id)
      ? 0.76
      : /bunny|cat|crab/.test(id)
        ? 1.23
        : 1;
const unit = (n: number) => Math.pow(2, n / 12);
export function sound(m: Mixer) {
  let ctx: AudioContext | undefined,
    channels: Record<Channel, GainNode>,
    scene: Scene = "lab",
    breeze: GainNode,
    bed: GainNode;
  let sequence: GainNode | undefined,
    bedID = 0,
    started = false;
  const decoded: Partial<Record<Clip, AudioBuffer>> = {},
    loading: Partial<Record<Clip, Promise<AudioBuffer | undefined>>> = {};
  const last: Record<string, number> = {};
  const now = () => ctx!.currentTime;
  function load(id: Clip) {
    if (!loading[id]) {
      const raw = atob(clips[id]),
        data = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
      loading[id] = new Promise<AudioBuffer | undefined>((resolve) => {
        ctx!.decodeAudioData(
          data.buffer,
          (b) => {
            decoded[id] = b;
            resolve(b);
          },
          () => resolve(undefined),
        );
      });
    }
    return loading[id]!;
  }
  function fade(node: GainNode, value: number, seconds = 0.024) {
    const t = now();
    node.gain.cancelScheduledValues(t);
    node.gain.setTargetAtTime(value, t, seconds);
  }
  // Only the current music and the sea loop are active. Discard stale async decodes.
  const playing = new Set<{
    stop(): void;
    media?: HTMLAudioElement;
    sync?(): void;
  }>();
  function startMedia(media: HTMLAudioElement) {
    if (!document.hidden && media.paused)
      void media.play().catch(() => {
        // Some WebViews require the next direct user gesture. unlock retries.
      });
  }
  function stream(path: string, gain: number, output: GainNode) {
    const c = ctx!;
    const media = new Audio(path);
    media.loop = true;
    function release() {
      media.pause();
      media.removeAttribute("src");
      media.load();
    }
    // In a file/opaque origin the media can play but a Web Audio source
    // receives only silence. Keep these loops on the native media path.
    if (
      !c.createMediaElementSource ||
      location.protocol === "file:" ||
      location.origin === "null"
    ) {
      const channel = output === breeze ? "ambient" : "score";
      const sync = () => {
        const value = ((gain * m.levels[channel]) / 100) * output.gain.value;
        media.muted = m.muted || !m.enabled[channel] || value < 0.001;
        media.volume = Math.min(1, Math.max(0, value));
      };
      sync();
      media.addEventListener("timeupdate", sync);
      startMedia(media);
      playing.add({
        media,
        sync,
        stop() {
          media.removeEventListener("timeupdate", sync);
          release();
        },
      });
      return;
    }
    const src = c.createMediaElementSource(media);
    const level = c.createGain();
    level.gain.value = 0;
    src.connect(level).connect(output);
    startMedia(media);
    fade(level, gain, 0.22);
    playing.add({
      media,
      stop() {
        fade(level, 0, 0.06);
        window.setTimeout(() => {
          release();
          src.disconnect();
          level.disconnect();
        }, 300);
      },
    });
  }
  function score() {
    const token = ++bedID;
    for (const loop of playing) loop.stop();
    playing.clear();
    function loop(id: Clip, gain: number) {
      const output = id === "shore" ? breeze : bed;
      if (HOST) {
        try {
          stream(clips[id], gain, output);
        } catch {
          // Music is optional. Keep the game's sample and synthesizer buses.
        }
        return;
      }
      void load(id).then((b) => {
        if (!b || token !== bedID) return;
        const c = ctx!,
          src = c.createBufferSource(),
          level = c.createGain();
        src.buffer = b;
        src.loop = true;
        level.gain.value = 0;
        src.connect(level).connect(output);
        src.start();
        fade(level, gain, 0.22);
        playing.add({
          stop() {
            fade(level, 0, 0.11);
            src.stop(now() + 0.75);
          },
        });
      });
    }
    loop(scene, scene === "lab" ? 0.57 : 0.52);
    if (scene === "lab") loop("shore", 0.26);
  }
  function volume() {
    if (!ctx) return;
    if (HOST) for (const loop of playing) loop.sync?.();
    for (const name of Object.keys(channels) as Channel[])
      fade(
        channels[name],
        m.muted || !m.enabled[name] ? 0 : m.levels[name] / 100,
        0.009,
      );
    if (!started && !silent(m)) {
      started = true;
      for (const id of ["foley", "cries", "crack", "fanfare"] as const)
        void load(id);
      score();
    }
  }
  function unlock() {
    if (!window.AudioContext) return;
    if (!ctx) {
      try {
        ctx = new AudioContext();
      } catch {
        return;
      }
      const master = ctx.createDynamicsCompressor();
      master.threshold.value = -11;
      master.ratio.value = 5;
      master.knee.value = 10;
      master.connect(ctx.destination);
      channels = {
        score: ctx.createGain(),
        ambient: ctx.createGain(),
        sfx: ctx.createGain(),
        voices: ctx.createGain(),
      };
      for (const node of Object.values(channels)) {
        node.gain.value = 0;
        node.connect(master);
      }
      breeze = ctx.createGain();
      breeze.connect(channels.ambient);
      bed = ctx.createGain();
      bed.connect(channels.score);
      volume();
    }
    if (!document.hidden && ctx.state === "suspended")
      void ctx.resume().catch(() => {});
    if (HOST)
      for (const loop of playing) if (loop.media) startMedia(loop.media);
  }
  function duck(amount: number, duration: number) {
    fade(bed, amount, 0.032);
    bed.gain.setTargetAtTime(1, now() + duration, 0.16);
  }
  // All one-shots share a short attack and release to prevent clicks at slice boundaries.
  function sample(
    id: Clip,
    start: number,
    len: number,
    vol: number,
    rate = 1,
    delay = 0,
    channel: Channel = "sfx",
    tail = 1,
  ) {
    if (!ctx || !m.enabled[channel] || m.muted) return;
    const b = decoded[id];
    // A first gesture can start the experiment before the audio thread has decoded it.
    if (!b) {
      const owner = sequence,
        requested = now();
      void load(id).then((buffer) => {
        const elapsed = now() - requested;
        if (buffer && owner === sequence && !document.hidden && elapsed < 0.15)
          sample(
            id,
            start,
            len,
            vol,
            rate,
            Math.max(0, delay - elapsed),
            channel,
            tail,
          );
      });
      return;
    }
    const src = ctx.createBufferSource(),
      level = ctx.createGain(),
      t = now() + delay;
    const stop = t + len / rate;
    src.buffer = b;
    src.playbackRate.setValueAtTime(rate, t);
    if (tail !== 1)
      src.playbackRate.exponentialRampToValueAtTime(rate * tail, stop);
    level.gain.setValueAtTime(0, t);
    level.gain.linearRampToValueAtTime(vol, t + 0.002);
    level.gain.setValueAtTime(vol, stop - Math.min((len / rate) * 0.25, 0.08));
    level.gain.linearRampToValueAtTime(0, stop);
    src
      .connect(level)
      .connect(channel === "sfx" && sequence ? sequence : channels[channel]);
    src.start(t, start);
    src.stop(stop + 0.005);
  }
  function tone(
    hz: number,
    to: number,
    length: number,
    amp: number,
    delay = 0,
    bus: Channel = "sfx",
  ) {
    if (!ctx || m.muted || !m.enabled[bus]) return;
    const t = now() + delay,
      osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(amp, t + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc
      .connect(gain)
      .connect(bus === "sfx" && sequence ? sequence : channels[bus]);
    osc.start(t);
    osc.stop(t + length);
  }
  function notes(
    pitches: number[],
    step = 0.08,
    volume = 0.09,
    bus: Channel = "sfx",
    offset = 0,
  ) {
    pitches.forEach((pitch, i) => {
      const t = offset + i * step,
        hz = 440 * unit(pitch - 69);
      tone(hz, hz, 0.46, volume, t, bus);
      tone(hz * 2.003, hz * 2, 0.17, volume * 0.42, t, bus);
      tone(hz * 3.92, hz * 4, 0.055, volume * 0.17, t, bus);
    });
  }
  function sparkle(gain = 0.65, delay = 0, rate = 1) {
    sample("foley", 10.42, 1.16, gain, rate, delay);
  }
  function strike(big: boolean, rate = 1, vol = 1) {
    sample(
      "foley",
      big ? 8.984 : 5.984,
      big ? 0.63 : 0.49,
      vol * (big ? 0.56 : 0.355),
      rate * (0.95 + Math.random() * 0.1),
    );
    if (big) tone(120, 44, 0.26, 0.22);
  }
  function voice(id: string, departing = false) {
    const c = species.get(id);
    if (!c) return;
    if (c.gate) {
      const cry = id === "tide" ? "whale" : id === "midnight" ? "cat" : "rex";
      sample(
        "cries",
        call[cry][0],
        call[cry][1],
        0.53,
        id === "caldera" ? 0.51 : 0.68,
        0,
        "voices",
        0.74,
      );
      if (!departing) {
        notes(motifs[id], 0.126, 0.14, "voices");
        notes(motifs[id], 0.126, 0.043, "voices", 0.275);
        duck(0.26, 1.04);
      }
      return;
    }
    const [a, b] = parts(id);
    const pitch = unit(((c.slot * 5) % 9) - 4),
      delay = departing ? 0 : b === "phone" ? 0.23 : b === "clock" ? 0.29 : 0;
    if (!departing) {
      if (b === "phone") notes([83, 78, 86, 83], 0.059, 0.065, "voices");
      if (b === "clock") notes([90, 90], 0.134, 0.086, "voices");
      if (b === "bolt") sample("crack", 1.4, 0.52, 0.68, 1.86, 0, "voices");
      if (b === "cream" || b === "cloud")
        sample(
          "foley",
          1.5,
          0.68,
          0.27,
          b === "cream" ? 1.4 : 0.72,
          0,
          "voices",
        );
      if (b === "umbrella") sample("foley", 4.46, 0.4, 0.62, 1, 0, "voices");
    }
    const [at, len] = call[a];
    sample(
      "cries",
      at,
      len,
      a === "crab" ? 0.88 : 0.47,
      pitch,
      delay,
      "voices",
      departing ? 0.36 : 1,
    );
    if (b in call && !departing) {
      const [at2, len2] = call[b as Animal];
      sample(
        "cries",
        at2,
        len2,
        0.41,
        1.08 / pitch,
        (len / pitch) * 0.8,
        "voices",
      );
    }
  }
  function play(key: string) {
    if (!ctx || silent(m) || document.hidden) return;
    const [id, target] = key.split(":");
    const t = now();
    if (
      t - (last[id] ?? -5) <
      (id === "hit"
        ? 0.083
        : id === "boom"
          ? 0.106
          : id === "cue"
            ? 0.22
            : species.has(id)
              ? 0.37
              : 0.032)
    )
      return;
    last[id] = t;
    if (species.has(id)) {
      voice(id);
      return;
    }
    if (id.startsWith("mash")) {
      const n = Number(id.slice(4)),
        rate = unit(n - 6);
      sample("foley", 5.993, 0.165, 0.23, rate);
      tone(170 * rate, 84 * rate, 0.118, 0.16);
      if (n >= 9) notes([62 + n], 0, 0.045);
      return;
    }
    if (id.startsWith("perfect")) {
      const rise = Number(id.slice(7) || 1) * 2;
      notes([66 + rise, 70 + rise, 73 + rise], 0.052, 0.107);
      sparkle(0.77, 0, 1 + rise * 0.027);
      strike(true, 1.34, 0.67);
      duck(0.57, 0.32);
      return;
    }
    switch (id) {
      case "cast": {
        const actor = species.get(target);
        if (actor) {
          duck(actor.gate ? 0.48 : 0.7, 0.36);
          performSignature(actor.slot, sample, notes);
        }
        break;
      }
      case "click":
        sample("foley", 0, 0.12, 0.19, 1 + Math.random() * 0.06);
        break;
      case "select":
        sample("foley", 2.97, 0.19, 0.42);
        tone(490, 980, 0.114, 0.082);
        break;
      case "motor":
        sample("crack", 1.02, 1.45, 0.6, 0.97);
        break;
      case "alarm":
        notes([79, 74, 79, 74], 0.152, 0.13);
        break;
      case "blast":
        sample("crack", 3.32, 0.68, 0.89, 0.67);
        strike(true, 0.72);
        break;
      case "drop":
        sample("foley", 1.43, 1.18, 0.38, 0.94);
        break;
      case "cue":
      case "opportunity":
        notes([78, 85], 0.073, 0.071);
        break;
      case "hit":
      case "boom":
        strike(id === "boom", weight(target));
        break;
      case "parry":
      case "break":
        sample("crack", 3.475, 0.48, 0.82, id === "parry" ? 1.35 : 0.93);
        notes([81, 88]);
        break;
      case "ko":
        sample("foley", 4.48, 0.49, 0.64, 0.68, 0, "sfx", 0.45);
        tone(530, 88, 0.61, 0.1);
        voice(target, true);
        break;
      case "highlight":
        notes([70, 77, 82, 89], 0.068);
        sparkle(0.74, 0.1);
        break;
      case "tier":
        notes([83], 0, 0.058);
        break;
      case "miss":
        tone(188, 85, 0.25, 0.12);
        sample("foley", 0, 0.12, 0.27, 0.55);
        break;
      case "start":
        notes([52, 59, 64], 0.089);
        strike(true, 1.2);
        break;
      case "win":
        duck(0.12, 1.34);
        sample("fanfare", 0, 2.23, 0.64);
        break;
      case "lose":
        duck(0.36, 0.91);
        notes([62, 57, 53], 0.196, 0.14);
        sample("foley", 1.47, 0.82, 0.21, 0.67);
        break;
      case "medal":
        notes([72, 76, 79, 83, 88], 0.109, 0.099);
        sparkle(1, 0.3);
        break;
    }
  }
  function beginSequence(key: string) {
    if (!ctx) return;
    sequence = ctx.createGain();
    sequence.connect(channels.sfx);
    duck(0.45, 3.8);
    if (key === "motor") play(key);
    else {
      sample("foley", 1.47, 1.03, 0.41, 1.21);
      sample("crack", 1.08, 1.55, 0.67, 0.925);
    }
  }
  function shell(event: string, star: number, id: string) {
    if (!ctx || silent(m)) return;
    switch (event) {
      case "lock":
        sample("foley", 0, 0.125, 0.53, 0.73);
        break;
      case "pulse":
        tone(116, 41, 0.335, 0.34);
        tone(102, 51, 0.19, 0.19, 0.155);
        break;
      case "crack":
        sample("crack", 3.11, 0.38, 0.92);
        if (id.includes("phone")) notes([71, 66, 74], 0.065, 0.079);
        else if (id.includes("clock")) notes([80, 80], 0.136, 0.075);
        else if (id.includes("rex") || id.includes("cat")) {
          const a = id.includes("cat") ? "cat" : "rex";
          sample("cries", call[a][0], 0.38, 0.26, 0.8, 0, "voices");
        } else if (star >= 4 || id.includes("cream")) sparkle(0.52, 0, 1.51);
        break;
      case "hush":
        if (sequence) fade(sequence, 0, 0.012);
        fade(bed, 0, 0.018);
        fade(breeze, 0, 0.018);
        break;
      case "burst":
        if (sequence) fade(sequence, 1, 0.006);
        fade(breeze, 1, 0.24);
        sample("crack", 3.455, 0.53, 0.96, star === 5 ? 0.73 : 1);
        strike(true, star >= 4 ? 0.82 : 1);
        duck(0.22, 0.75);
        break;
      case "glow":
        sparkle(star === 4 ? 1.4 : 0.82);
        if (star === 4) notes([66, 71, 74, 78, 83], 0.08, 0.11);
        else if (star === 5) {
          sample("fanfare", 4, 3.43, 0.57, 1, 0, "score");
          duck(0.08, 2.85);
        } else notes([68, 71, 78], 0.09, 0.08);
    }
  }
  function endSequence(completed: boolean) {
    if (!ctx || !sequence) return;
    fade(sequence, 0, 0.019);
    sequence = undefined;
    fade(breeze, 1, 0.12);
    if (!completed || silent(m)) fade(bed, 1, 0.12);
  }
  return {
    play,
    volume,
    unlock,
    beginSequence,
    shell,
    endSequence,
    setScene(next: Scene) {
      scene = next;
      if (started) score();
    },
    hide() {
      if (HOST) for (const loop of playing) loop.media?.pause();
      if (ctx) void ctx.suspend().catch(() => {});
    },
    resume() {
      if (ctx) unlock();
    },
  };
}
