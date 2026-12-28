import type { StoragePort } from "./progress";
declare const HOST: boolean;
export type Platform = {
  port: StoragePort;
  share?: (image: string) => Promise<unknown>;
  browser: boolean;
};
type Options = { miniToolEnv?: { buildVersion?: number | string } };
type Bridge = {
  getLaunchOptions?(): Promise<Options>;
  getStorage?(o: { key: string }): Promise<{ data: string | null }>;
  setStorage?(o: { key: string; data: string }): Promise<unknown>;
  share?(o: { type: "image"; image_resource: string }): Promise<unknown>;
};
function version(options?: Options) {
  const v = String(options?.miniToolEnv?.buildVersion);
  return /^[1-9]\d{6,}$/.test(v) && Number.isSafeInteger(Number(v))
    ? Math.floor(Number(v) / 1000)
    : 0;
}
export async function platform(): Promise<Platform> {
  if (!HOST)
    return {
      browser: true,
      port: {
        read: async (key) => localStorage.getItem(key),
        write: async (key, v) => localStorage.setItem(key, v),
      },
    };
  const xhs = (
    window as Window & { xhs?: { launchOptions?: Options; miniTool?: Bridge } }
  ).xhs;
  const api = xhs?.miniTool;
  const v =
    version(xhs?.launchOptions) || version(await api?.getLaunchOptions?.());
  if (v < 9460 || !api?.getStorage || !api.setStorage)
    throw Error("无法访问小工具存储。请更新客户端并重新打开。");
  return {
    browser: false,
    port: {
      read: async (key) => (await api.getStorage!({ key })).data,
      write: async (key, data) => {
        await api.setStorage!({ key, data });
      },
    },
    share:
      v >= 9530 && api.share
        ? (image) => api.share!({ type: "image", image_resource: image })
        : undefined,
  };
}
export const random = () => crypto.getRandomValues(new Uint32Array(1))[0];
