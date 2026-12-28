import { buildSync } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { zipSync, unzipSync } from "fflate";
import assert from "node:assert/strict";
const compile = (entry) =>
  buildSync({
    entryPoints: ["src/" + entry + ".ts"],
    bundle: true,
    write: false,
    format: "iife",
    target: ["es2017", "chrome61"],
    minify: true,
    legalComments: "none",
  }).outputFiles[0].contents;
const zip = (files) =>
  zipSync(files, { level: 9, mtime: new Date("2026-01-01T00:00:00Z") });
const files = {
  "index.html": readFileSync("src/probe.html"),
  "app.js": compile("probe"),
};
const pack = zip(files);
const extracted = unzipSync(pack);
assert(pack.length <= 10 * 1024 ** 2 && Object.keys(extracted).length === 2);
assert(
  !/\beval\(|new Function\(|\bfetch\(/.test(
    Buffer.from(files["app.js"]).toString(),
  ),
);
mkdirSync("dist/probe", { recursive: true });
for (const [name, bytes] of Object.entries(files)) {
  assert(Buffer.from(bytes).equals(extracted[name]));
  writeFileSync("dist/probe/" + name, bytes);
}
writeFileSync("dist/probe.zip", pack);
const raw = Object.values(files).reduce((v, b) => v + b.length, 0);
assert(raw < 30 * 1024 ** 2);
console.log({ probeBytes: raw, zip: pack.length });
writeFileSync("review/app.js", compile("review"));
const review = {};
for (const path of [
  "index.html",
  "app.js",
  "review.css",
  ...[1, 2, 3, 4, 5, 6].map((n) => "art/" + n + ".png"),
]) {
  review[path] = readFileSync("review/" + path);
}
const reviewZip = zip(review);
const checked = unzipSync(reviewZip);
for (const path of Object.keys(review))
  assert(review[path].equals(checked[path]));
writeFileSync("dist/WhatTheHatch-P1-review.zip", reviewZip);
console.log({ reviewZip: reviewZip.length });
writeFileSync("p2/app.js", compile("game"));
const slice = {};
for (const path of [
  "index.html",
  "app.js",
  "game.css",
  "art/5.png",
  "art/lab.png",
  "art/caldera.png",
  "art/eclipse.png",
]) {
  slice[path] = readFileSync("p2/" + path);
}
const delivery = zip(slice);
const restored = unzipSync(delivery);
for (const file in slice) assert(slice[file].equals(restored[file]));
writeFileSync("dist/WhatTheHatch-P2.zip", delivery);
console.log({ sliceZip: delivery.length });
