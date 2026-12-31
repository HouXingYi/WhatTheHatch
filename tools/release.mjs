import { channels, coreVersion, options, target } from "./channels/index.mjs";
import { assetsFor } from "./assets.mjs";
import { build, buildSync } from "esbuild";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, relative, sep } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { zipSync, unzipSync } from "fflate";
import assert from "node:assert/strict";

function revision() {
  // Source exports without Git metadata can still be built and compared.
  const git = (...args) =>
    execFileSync("git", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  try {
    return {
      commit: git("rev-parse", "HEAD"),
      dirty: !!git("status", "--porcelain", "--untracked-files=normal"),
    };
  } catch {
    return null;
  }
}
const source = revision();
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

const args = process.argv.slice(2);
const targets = args.length
  ? args.map((arg) => (arg === "--mini" ? "xhs" : arg))
  : Object.keys(channels);
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const selected = new Map();
assert.match(coreVersion, semver);
for (const id of new Set(targets)) {
  const channel = await target(id);
  assert.match(channel.version, semver);
  selected.set(id, channel);
}
for (const [id, channel] of selected) {
  const dest = "dist/" + channel.directory;
  const output = await build({
    ...options(channel),
    entryPoints: ["src/release/index.ts"],
    outfile: dest + "/app.js",
    assetNames: "sound/[name]",
    bundle: true,
    write: false,
    metafile: true,
    format: "iife",
    minify: true,
    legalComments: "none",
    loader: { ".mp3": "base64", ".html": "text", ".css": "text" },
  });
  for (const path of Object.keys(output.metafile.inputs)) {
    if (path.startsWith("src/platforms/"))
      assert(
        path.startsWith("src/platforms/" + channel.adapter + "/") ||
          path.startsWith("src/platforms/common/"),
        "Cross-platform dependency: " + path,
      );
  }
  const files = {};
  for (const file of output.outputFiles)
    files[relative(dest, file.path).split(sep).join("/")] = file.contents;
  const app = files["app.js"];
  for (const file of assets) files[file] = readFileSync("game/" + file);
  channel.prepare?.(files, cards);
  const js = Buffer.from(app).toString();
  assert(
    !/\beval\(|new Function\(|\bfetch\(|XMLHttpRequest|WebSocket/.test(js),
  );

  const expanded = Object.values(files).reduce((n, b) => n + b.length, 0);
  const zip = zipSync(files, {
    level: 9,
    mtime: new Date(2026, 0, 1, 8),
  });
  const unpacked = unzipSync(zip);
  assert.equal(Object.keys(unpacked).length, Object.keys(files).length);
  channel.validate?.(js, app, { packed: zip.length, expanded });
  assert(
    channel.exhibit ||
      (!js.includes('class="samples"') &&
        !js.includes('data-do="rank:') &&
        !js.includes("全员到齐")),
  );
  for (const [file, data] of Object.entries(files)) {
    assert(Buffer.from(data).equals(unpacked[file]));

    mkdirSync(dirname(dest + "/" + file), { recursive: true });
    writeFileSync(dest + "/" + file, data);
  }
  if (channel.localEntry) writeFileSync(channel.localEntry, app);
  const path = "dist/WhatTheHatch-" + channel.archive + ".zip";
  writeFileSync(path, zip);
  // Hash the shared inputs used by this exact build, including original media.
  const shared = Object.keys(output.metafile.inputs).filter(
    (path) => !path.startsWith("src/platforms/"),
  );
  const digest = createHash("sha256");
  for (const path of [
    ...shared,
    ...assets.map((file) => "game/" + file),
  ].sort()) {
    digest
      .update(path + "\0")
      .update(createHash("sha256").update(readFileSync(path)).digest());
  }
  const manifest = {
    source,
    node: process.version,
    sharedSha256: digest.digest("hex"),
    channel: id,
    coreVersion,
    version: channel.version,
    path,
    files: Object.keys(files).length,
    expanded,
    zip: zip.length,
    sha256: createHash("sha256").update(zip).digest("hex"),
  };
  mkdirSync("dist/manifests", { recursive: true });
  writeFileSync(
    "dist/manifests/" + id + ".json",
    JSON.stringify(manifest, null, 2) + "\n",
  );
  console.log(manifest);
}
