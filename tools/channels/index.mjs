import { resolve } from "node:path";
import { readFileSync } from "node:fs";

export const coreVersion = JSON.parse(
  readFileSync("package.json", "utf8"),
).version;
export const channels = {
  web: {
    adapter: "web",
    directory: "web",
    archive: "browser",
    version: coreVersion,
    localEntry: "game/app.js",
  },
  bilibili: async () => (await import("./bilibili.mjs")).bilibili,
  xhs: async () => (await import("./xhs.mjs")).xhs,
  gallery: {
    adapter: "web",
    directory: "gallery",
    archive: "gallery",
    version: coreVersion,
    exhibit: true,
  },
};
export async function target(id) {
  if (!Object.hasOwn(channels, id)) throw Error("Unknown target: " + id);
  const value = channels[id];
  return typeof value === "function" ? value() : value;
}
export function options(channel) {
  return {
    alias: { "@platform": resolve("src/platforms", channel.adapter) },
    define: {
      GAME_VERSION: JSON.stringify(coreVersion),
      EXHIBIT: String(!!channel.exhibit),
      ...channel.define,
    },
    plugins: channel.plugins || [],
    target: ["chrome61", "es2017"],
  };
}
