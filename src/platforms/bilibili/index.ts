import type { Platform } from "../types";

const sides = ["top", "right", "bottom", "left"] as const;
type Container = { safeArea: Record<(typeof sides)[number], number> };
type Toy = {
  isSupport(ability: string): Promise<boolean>;
  getContainerState(): Promise<Container>;
  onContainerChange(callback: (state: Container) => void): () => void;
  checkInputSafety(req: {
    text: string;
    scene: string;
  }): Promise<{ passed: boolean; status: "ok" | "rejected" | "unavailable" }>;
  sharePicture(req: { base64Data: string }): Promise<void>;
};
const sdk = () => (window as Window & { toy?: Toy }).toy;
async function supports(api: Toy, ability: keyof Toy) {
  try {
    return typeof api[ability] === "function" && (await api.isSupport(ability));
  } catch {
    return false;
  }
}

function applyInsets({ safeArea: a }: Container) {
  if (
    !a ||
    sides.some((k) => !Number.isFinite(a[k]) || a[k] < 0) ||
    a.top + a.bottom >= innerHeight ||
    a.left + a.right >= innerWidth
  )
    return;
  const style = document.documentElement.style;
  for (const k of sides) style.setProperty("--toy-" + k, a[k] + "px");
}

// The listener includes an initial snapshot. Older hosts may only have
// the one-shot getter. Never wait on either API before starting the game.
async function observe(api: Toy) {
  if (await supports(api, "onContainerChange")) {
    try {
      const off = api.onContainerChange(applyInsets);
      window.addEventListener("pagehide", (e) => {
        if (!e.persisted) off();
      });
      return;
    } catch {
      /* Web previews may not have a native bridge. */
    }
  }
  if (!(await supports(api, "getContainerState"))) return;
  let revision = 0;
  const refresh = async () => {
    const request = ++revision;
    try {
      const state = await api.getContainerState();
      if (request === revision) applyInsets(state);
    } catch {
      /* CSS provides the fallback. */
    }
  };
  window.addEventListener("resize", refresh);
  void refresh();
}

async function checkNickname(text: string) {
  const api = sdk();
  if (!api || !(await supports(api, "checkInputSafety")))
    throw Error("unavailable");
  const result = await api.checkInputSafety({ text, scene: "nickname" });
  if (result.status === "rejected") return false;
  if (!result.passed || result.status !== "ok") throw Error("unavailable");
  return true;
}

export async function platform(): Promise<Platform> {
  const result: Platform = {
    port: {
      read: async (key) => localStorage.getItem(key),
      write: async (key, value) => localStorage.setItem(key, value),
    },
    checkNickname,
  };
  const connect = async () => {
    const api = sdk();
    if (!api) return;
    void observe(api);
    if (await supports(api, "sharePicture"))
      result.share = (image) => api.sharePicture({ base64Data: image });
  };
  if (sdk()) void connect();
  else
    document
      .getElementById("toy-sdk")
      ?.addEventListener("load", connect, { once: true });
  return result;
}
