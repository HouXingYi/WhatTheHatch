import type { Platform } from "../types";

export async function platform(): Promise<Platform> {
  return {
    port: {
      read: async (key) => localStorage.getItem(key),
      write: async (key, v) => localStorage.setItem(key, v),
    },
    saveImage(image, filename) {
      const a = document.createElement("a");
      a.href = image;
      a.download = filename;
      a.click();
    },
  };
}
