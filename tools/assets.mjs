// The local server and the ZIP builder use the exact same allowlist.
export function assetsFor(cards) {
  return [
    "index.html",
    "game.css",
    "lab.css",
    ...["caldera", "tide", "midnight", "eclipse", "island", "lab"].map(
      (x) => "art/" + x + ".webp",
    ),
    ...cards.flatMap((c) =>
      (c.gate ? [1] : [1, 2, 3, 4, 5]).map(
        (star) =>
          "art/thumb/" + c.id + (star === 1 ? "" : "-" + star) + ".webp",
      ),
    ),
  ];
}
