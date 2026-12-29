let audio: AudioContext | undefined;
let enabled = true;
export const audible = () => enabled;
export function unlock() {
  if (!enabled || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
}
export function mute() {
  enabled = !enabled;
  if (enabled) unlock();
  else void audio?.suspend();
}
function tone(
  hz: number,
  to: number,
  seconds: number,
  delay: number,
  level: number,
  type: OscillatorType = "sine",
) {
  if (!audio || !enabled) return;
  const o = audio.createOscillator(),
    v = audio.createGain(),
    t = audio.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(to, t + seconds);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(level, t + 0.015);
  v.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  o.connect(v).connect(audio.destination);
  o.start(t);
  o.stop(t + seconds);
}
export function call(id: string) {
  if (id === "caldera") {
    for (let i = 0; i < 8; i++)
      tone(112 + 14 * i, 36 + i, 0.96, 0.032 * i, 0.039, "sawtooth");
  } else if (id === "eclipse") {
    tone(120, 69, 1.65, 0, 0.18, "triangle");
    [294, 440, 554, 659, 880, 1109].forEach((n, i) =>
      tone(n, n, 1.45, i * 0.101, 0.093),
    );
  } else if (id === "clock-panda") {
    for (let i = 0; i < 6; i++)
      tone(i % 2 ? 932 : 1397, 981, 0.22, 0.07 * i, 0.051, "triangle");
  } else if (id === "croc-phone") {
    tone(540, 740, 0.28, 0, 0.086);
    tone(133, 36, 0.19, 0.298, 0.23, "triangle");
  } else
    for (let i = 0; i < 4; i++)
      tone(349 + i * 81, 690 + i * 72, 0.226, 0.077 * i, 0.082);
}
export const tap = () => tone(699, 859, 0.118, 0, 0.058);
export const chime = () =>
  [523, 659, 784, 1046].forEach((n, i) => tone(n, n, 0.73, 0.095 * i, 0.099));
export const breakShell = () => {
  tone(142, 43, 0.42, 0, 0.27, "triangle");
  chime();
};
