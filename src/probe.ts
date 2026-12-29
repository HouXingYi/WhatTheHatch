import { viewer } from "./viewer";
import { samples } from "./model/index";
interface Options {
  miniToolEnv?: { buildVersion?: number | string };
}
interface Bridge {
  getLaunchOptions?(): Promise<Options>;
  getStorage?(arg: { key: string }): Promise<{ data: string | null }>;
  setStorage?(arg: { key: string; data: string }): Promise<unknown>;
  share?: unknown;
}
const xhs = (
  window as Window & { xhs?: { launchOptions?: Options; miniTool?: Bridge } }
).xhs;
const byId = (id: string) => document.getElementById(id)!;
const put = (id: string, detail: string) => {
  byId(id).textContent = detail;
};
const api = xhs?.miniTool;
function version(options?: Options) {
  const raw = String(options?.miniToolEnv?.buildVersion);
  return /^[1-9]\d{6,}$/.test(raw) && Number.isSafeInteger(Number(raw))
    ? Math.floor(Number(raw) / 1000)
    : 0;
}
async function inspect() {
  let client = version(xhs?.launchOptions);
  if (!client && api?.getLaunchOptions)
    client = version(await api.getLaunchOptions());
  put(
    "sdk",
    "客户端 " +
      (client || "未知") +
      " · 图片分享 " +
      (client >= 9530 && typeof api?.share === "function"
        ? "接口存在，未调用"
        : "未确认"),
  );
  if (client < 9460 || !api?.getStorage || !api.setStorage) return;
  const key = "wth.probe.p0.v1";
  const previous = (await api.getStorage({ key })).data;
  if (previous !== null && previous !== "" && previous !== '{"test":1}') {
    put("store", "测试键已有未知值，跳过写入");
    return;
  }
  const data = '{"test":1}';
  await api.setStorage({ key, data });
  put(
    "store",
    (await api.getStorage({ key })).data === data
      ? "专用测试键读写通过"
      : "读回不符",
  );
}
inspect().catch(() => put("store", "读取或写入失败，未切换存储"));
let audio: AudioContext | undefined;
byId("sound").addEventListener("click", async () => {
  try {
    audio = audio || new AudioContext();
    await audio.resume();
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    gain.gain.value = 0.048;
    osc.frequency.value = 740;
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.16);
    put("sound", "音频状态 " + audio.state + " · 再听");
  } catch {
    put("sound", "无法启动 Web Audio");
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) audio?.suspend();
});
try {
  const view = viewer(byId("canvas") as HTMLCanvasElement, (msg) =>
    put("status", msg),
  );
  function show(id: string, six = false) {
    const stats = view.select(id, 5, six);
    put(
      "status",
      stats.reduce((v, m) => v + m.triangles, 0) * (six ? 2 : 1) +
        " 面 · " +
        (six ? 12 : 2) +
        " 次绘制 · " +
        stats.reduce((v, m) => v + m.bytes, 0) +
        " B 缓冲",
    );
  }
  Object.keys(samples).forEach((key, i) =>
    byId("model" + i).addEventListener("click", () => show(key)),
  );
  byId("six").addEventListener("click", () => show("clock-panda", true));
  byId("action").addEventListener("click", view.act);
  show("clock-panda");
} catch (error) {
  console.warn(String(error));
  put("status", "WebGL 不可用，请换设备或重试。");
}
