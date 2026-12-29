import type { StoragePort } from "./progress";
declare const HOST: boolean;
declare const REWARD_ENABLED: boolean;
export type Platform = {
  port: StoragePort;
  share?: (image: string) => Promise<unknown>;
  reward?: () => Promise<unknown>;
};
type Options = { miniToolEnv?: { buildVersion?: number | string } };
type ButtonRect = { width: number; height: number; bottom: number };
type WindowInfo = {
  windowHeight: number;
  safeArea: { top: number; bottom: number };
  menuButtons?: Partial<
    Record<"capsule" | "back" | "me" | "share", ButtonRect>
  >;
};
type Bridge = {
  getWindowInfo?(): Promise<WindowInfo>;
  getLaunchOptions?(): Promise<Options>;
  getStorage?(o: { key: string }): Promise<{ data: string | null }>;
  setStorage?(o: { key: string; data: string }): Promise<unknown>;
  share?(o: { type: "image"; image_resource: string }): Promise<unknown>;
  rewardAuthor?(): Promise<unknown>;
};
// A missing or stalled bridge must never look like a new, empty journal.
function bounded<T>(task: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(
      () => reject(Error("小红书响应超时，请重新打开小工具。")),
      8000,
    );
    task.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
function observeWindow(api: Bridge, version: number) {
  if (version < 9490 || typeof api.getWindowInfo !== "function") return;
  let revision = 0;
  const refresh = async () => {
    const request = ++revision;
    try {
      const info = await bounded(api.getWindowInfo!());
      if (request !== revision) return;
      const { capsule, back, me, share } = info.menuButtons || {};
      const visible = (r?: ButtonRect): r is ButtonRect =>
        !!r && r.width > 0 && r.height > 0 && Number.isFinite(r.bottom);
      const buttons =
        version >= 9550 && visible(capsule)
          ? [capsule]
          : [back, me, share].filter(visible);
      // All measurements use the same origin. Don't add status-bar height twice.
      const top = Math.max(
        0,
        info.safeArea.top,
        ...buttons.map((r) => r.bottom),
      );
      const bottom = Math.max(0, info.windowHeight - info.safeArea.bottom);
      if (!(top + bottom < info.windowHeight)) return;
      const style = document.documentElement.style;
      style.setProperty("--hatch-top", top + "px");
      style.setProperty("--hatch-bottom", bottom + "px");
    } catch {
      // Older hosts can still supply CSS safe-area variables.
    }
  };
  void refresh();
  let pending = 0;
  window.addEventListener("resize", () => {
    clearTimeout(pending);
    pending = window.setTimeout(refresh, 100);
  });
}
function version(options?: Options) {
  const v = String(options?.miniToolEnv?.buildVersion);
  return /^[1-9]\d{6,}$/.test(v) && Number.isSafeInteger(Number(v))
    ? Math.floor(Number(v) / 1000)
    : 0;
}
export async function platform(): Promise<Platform> {
  if (!HOST)
    return {
      port: {
        read: async (key) => localStorage.getItem(key),
        write: async (key, v) => localStorage.setItem(key, v),
      },
    };
  const xhs = (
    window as Window & { xhs?: { launchOptions?: Options; miniTool?: Bridge } }
  ).xhs;
  const api = xhs?.miniTool;
  let v = version(xhs?.launchOptions);
  if (!v && typeof api?.getLaunchOptions === "function")
    v = version(await bounded(api.getLaunchOptions()));
  if (
    v < 9460 ||
    typeof api?.getStorage !== "function" ||
    typeof api.setStorage !== "function"
  )
    throw Error("无法访问小工具存储。请更新客户端并重新打开。");
  observeWindow(api, v);
  return {
    port: {
      read: async (key) => (await bounded(api.getStorage!({ key }))).data,
      write: async (key, data) => {
        await bounded(api.setStorage!({ key, data }));
      },
    },
    share:
      v >= 9530 && typeof api.share === "function"
        ? (image) => api.share!({ type: "image", image_resource: image })
        : undefined,
    // Leave close retention off. Only a tap in settings may open the panel.
    reward:
      REWARD_ENABLED && v >= 9533 && typeof api.rewardAuthor === "function"
        ? () => bounded(api.rewardAuthor!())
        : undefined,
  };
}
export const random = () => crypto.getRandomValues(new Uint32Array(1))[0];
