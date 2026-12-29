declare const HOST: boolean;
export const miniTool = typeof HOST !== "undefined" && HOST;

// Each scene samples its own frame intervals. Ignore isolated stalls such as
// shader uploads and lower resolution only after sustained pressure. The game
// clock, hit targets and physics coordinates stay in their original units.
export function pixelBudget() {
  let elapsed = 0,
    frames = 0,
    low = false;
  return {
    sample(dt: number) {
      if (!miniTool || low || dt <= 0) return false;
      elapsed += dt;
      frames++;
      if (elapsed < 2) return false;
      low = frames / elapsed < 24;
      elapsed = frames = 0;
      return low;
    },
    scale(w: number, h: number) {
      return Math.min(
        devicePixelRatio || 1,
        low ? 1 : 1.5,
        Math.sqrt((low ? 1000000 : 2000000) / Math.max(1, w * h)),
      );
    },
  };
}
