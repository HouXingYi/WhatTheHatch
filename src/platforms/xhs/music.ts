import type { StreamMusic } from "../types";
function startMedia(media: HTMLAudioElement) {
  if (!document.hidden && media.paused)
    void media.play().catch(() => {
      // Some WebViews require the next direct user gesture. unlock retries.
    });
}
export const streamMusic: StreamMusic = ({
  context: c,
  path,
  gain,
  output,
  mixer: m,
  channel,
  fade,
}) => {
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
    const sync = () => {
      const value = ((gain * m.levels[channel]) / 100) * output.gain.value;
      media.muted = m.muted || !m.enabled[channel] || value < 0.001;
      media.volume = Math.min(1, Math.max(0, value));
    };
    sync();
    media.addEventListener("timeupdate", sync);
    startMedia(media);
    return {
      resume: () => startMedia(media),
      pause: () => media.pause(),
      sync,
      stop() {
        media.removeEventListener("timeupdate", sync);
        release();
      },
    };
  }
  const src = c.createMediaElementSource(media);
  const level = c.createGain();
  level.gain.value = 0;
  src.connect(level).connect(output);
  startMedia(media);
  fade(level, gain, 0.22);
  return {
    resume: () => startMedia(media),
    pause: () => media.pause(),
    stop() {
      fade(level, 0, 0.06);
      window.setTimeout(() => {
        release();
        src.disconnect();
        level.disconnect();
      }, 300);
    },
  };
};
