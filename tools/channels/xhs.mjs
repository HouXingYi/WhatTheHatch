import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const { version, rewardAbility, paySetting } = JSON.parse(
  readFileSync("channels/xhs/publish.json", "utf8"),
);
// The creator upload page enforces 200 files, stricter than the CLI.
// Keep common one-star previews and bosses as single WebPs. Named SVG
// views bundle the rarer variants without re-encoding their pixels.
function packStarSheets(files, cards) {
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

export const xhs = {
  adapter: "xhs",
  directory: "mini",
  archive: "minitool",
  version,
  define: { REWARD_ENABLED: String(rewardAbility.rewardEnabled === true) },
  plugins: [music],
  prepare(files, cards) {
    assert.equal(paySetting.payMode, 0, "已选择免费发布");
    if (rewardAbility.rewardEnabled) {
      const message = rewardAbility.rewardMessage;
      assert(message && [...message].length <= 15 && !/\s/u.test(message));
    }
    packStarSheets(files, cards);
    assert(Object.keys(files).length <= 200, "小红书上传包最多包含 200 个文件");
    files["lab.css"] = Buffer.concat([
      files["lab.css"],
      readFileSync("src/platforms/xhs/safe-area.css"),
    ]);
    for (const id of ["lagoon", "giant", "rally", "shore"])
      assert(files["sound/" + id + ".mp3"]);
  },
  validate(js, app, { packed, expanded }) {
    assert(
      packed <= 10 * 1024 ** 2 && expanded <= 30 * 1024 ** 2,
      "小红书包体超限",
    );
    assert(
      !/localStorage|sessionStorage|indexedDB|\.download\b|window\.open\(|WebAssembly|new (Shared)?Worker\(/.test(
        js,
      ),
    );
    assert(app.length < 2 * 1024 ** 2);
  },
};
