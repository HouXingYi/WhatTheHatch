import type { PixelBudget } from "../types";
export const starThumbnail = (base: string, star: number) =>
  base + "-" + star + ".webp";
export function pixelBudget(): PixelBudget {
  return {
    adaptive: false,
    sample(_dt: number) {
      return false;
    },
    scale(w: number, h: number) {
      return Math.min(
        Math.max(devicePixelRatio, 1.5),
        2,
        1750 / Math.max(w, h),
      );
    },
  };
}
