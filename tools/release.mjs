import { buildSync } from "esbuild";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { zipSync, unzipSync } from "fflate";
import assert from "node:assert/strict";

mkdirSync("dist", { recursive: true });
buildSync({
  entryPoints: ["src/content.ts"],
  outfile: "dist/content.mjs",
  format: "esm",
  bundle: true,
});
const { cards } = await import("../dist/content.mjs");
const ids = cards.map((c) => c.id);
assert.equal(new Set(ids).size, 80);
const assets = [
  "index.html",
  "game.css",
  "lab.css",
  ...["caldera", "tide", "midnight", "eclipse", "island", "lab"].map(
    (x) => "art/" + x + ".webp",
  ),
  ...cards.flatMap((c) =>
    (c.gate ? [1] : [1, 2, 3, 4, 5]).map(
      (star) => "art/thumb/" + c.id + (star === 1 ? "" : "-" + star) + ".webp",
    ),
  ),
];
for (const name of ["browser", "minitool", "gallery"]) {
  const mini = name === "minitool",
    exhibit = name === "gallery";
  const dest = exhibit ? "dist/gallery" : "dist/mini";
  const app = buildSync({
    entryPoints: ["src/release/index.ts"],
    bundle: true,
    write: false,
    define: { HOST: String(mini), EXHIBIT: String(exhibit) },
    format: "iife",
    minify: true,
    legalComments: "none",
    loader: { ".mp3": "base64", ".html": "text", ".css": "text" },
    target: ["chrome61", "es2017"],
  }).outputFiles[0].contents;
  const files = { "app.js": app };
  for (const file of assets) files[file] = readFileSync("game/" + file);
  const js = Buffer.from(app).toString();
  assert(
    !/\beval\(|new Function\(|\bfetch\(|XMLHttpRequest|WebSocket/.test(js),
  );
  assert(!mini || !js.includes("localStorage"));
  const expanded = Object.values(files).reduce((n, b) => n + b.length, 0);
  const zip = zipSync(files, {
    level: 9,
    mtime: new Date("2026-01-01T00:00:00Z"),
  });
  const unpacked = unzipSync(zip);
  assert(
    Object.keys(unpacked).length <= 2000 &&
      expanded < 30 * 1024 ** 2 &&
      zip.length < 10 * 1024 ** 2,
  );
  assert(
    exhibit ||
      (!js.includes('class="samples"') &&
        !js.includes('data-do="rank:') &&
        !js.includes("全员到齐")),
  );
  mkdirSync(dest + "/art/thumb", { recursive: true });
  for (const [file, data] of Object.entries(files)) {
    assert(Buffer.from(data).equals(unpacked[file]));
    if (mini || exhibit) writeFileSync(dest + "/" + file, data);
  }
  if (!mini && !exhibit) writeFileSync("game/app.js", app);
  writeFileSync("dist/WhatTheHatch-" + name + ".zip", zip);
  console.log({
    name,
    files: Object.keys(files).length,
    expanded,
    zip: zip.length,
    sha256: createHash("sha256").update(zip).digest("hex"),
  });
}
