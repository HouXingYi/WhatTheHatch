import { assetsFor } from "./assets.mjs";
import { build, buildSync } from "esbuild";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, relative, sep } from "node:path";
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
const assets = assetsFor(cards);
// Match the custom entry to the rewardAbility field of the planned release.
const { rewardAbility } = JSON.parse(
  readFileSync(new URL("./minitool-publish.json", import.meta.url), "utf8"),
);
// The creator upload page enforces 200 files, stricter than the CLI.
// Keep common one-star previews and bosses as single WebPs. Named SVG
// views bundle the rarer variants without re-encoding their pixels.
function packStarSheets(files) {
  const side = 246;
  for (const { id, gate } of cards) {
    if (gate) continue;
    const base = "art/thumb/" + id;
    const views = [2, 3, 4, 5].map((star, i) => {
      const name = base + "-" + star + ".webp";
      const image = files[name];
      assert(image?.length > 0 && image.length <= 100 * 1024, name);
      delete files[name];
      const y = i * side;
      return (
        `<view id="s${star}" viewBox="0 ${y} ${side} ${side}"/>` +
        `<image y="${y}" width="${side}" height="${side}" xlink:href="data:image/webp;base64,${image.toString("base64")}"/>`
      );
    });
    files[base + ".svg"] = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${side}" height="${side}" viewBox="0 0 ${side} ${side}">` +
        views.join("") +
        "</svg>",
    );
  }
}
// Long ambient loops stream from the offline package. Keep the short, sliced
// effects in Web Audio for sample-accurate scheduling without a network API.
const music = {
  name: "minitool-music",
  setup(builder) {
    builder.onLoad(
      { filter: /[\\/](lagoon|giant|rally|shore)\.mp3$/ },
      ({ path }) => ({
        contents: readFileSync(path),
        loader: "file",
      }),
    );
  },
};
const targets = process.argv.includes("--mini")
  ? ["minitool"]
  : ["browser", "minitool", "gallery"];
for (const name of targets) {
  const mini = name === "minitool",
    exhibit = name === "gallery";
  const dest = exhibit ? "dist/gallery" : "dist/mini";
  const output = await build({
    entryPoints: ["src/release/index.ts"],
    outfile: dest + "/app.js",
    assetNames: "sound/[name]",
    plugins: mini ? [music] : [],
    bundle: true,
    write: false,
    define: {
      HOST: String(mini),
      EXHIBIT: String(exhibit),
      REWARD_ENABLED: String(mini && rewardAbility?.rewardEnabled === true),
    },
    format: "iife",
    minify: true,
    legalComments: "none",
    loader: { ".mp3": "base64", ".html": "text", ".css": "text" },
    target: ["chrome61", "es2017"],
  });
  const files = {};
  for (const file of output.outputFiles)
    files[relative(dest, file.path).split(sep).join("/")] = file.contents;
  const app = files["app.js"];
  for (const file of assets) files[file] = readFileSync("game/" + file);
  if (mini) {
    packStarSheets(files);
    assert(Object.keys(files).length <= 200, "小红书上传包最多包含 200 个文件");
    files["lab.css"] = Buffer.concat([
      files["lab.css"],
      readFileSync("src/release/minitool.css"),
    ]);
    for (const id of ["lagoon", "giant", "rally", "shore"])
      assert(files["sound/" + id + ".mp3"]);
  }
  const js = Buffer.from(app).toString();
  assert(
    !/\beval\(|new Function\(|\bfetch\(|XMLHttpRequest|WebSocket/.test(js),
  );
  if (mini) {
    assert(
      !/localStorage|sessionStorage|indexedDB|\.download\b|window\.open\(|WebAssembly|new (Shared)?Worker\(/.test(
        js,
      ),
    );
    assert(app.length < 2 * 1024 ** 2);
  }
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
  for (const [file, data] of Object.entries(files)) {
    assert(Buffer.from(data).equals(unpacked[file]));
    if (mini || exhibit) {
      mkdirSync(dirname(dest + "/" + file), { recursive: true });
      writeFileSync(dest + "/" + file, data);
    }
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
