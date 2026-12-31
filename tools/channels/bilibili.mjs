import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const { version, name } = JSON.parse(
  readFileSync("channels/bilibili/publish.json", "utf8"),
);
const sdk = "https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js";

export const bilibili = {
  adapter: "bilibili",
  directory: "bilibili",
  archive: "bilibili-toy",
  version,
  prepare(files) {
    const html = files["index.html"]
      .toString()
      .replace(/<title>.*?<\/title>/, "<title>" + name + "</title>")
      .replace(
        "</head>",
        `  <script id="toy-sdk" async src="${sdk}"></script>\n  </head>`,
      );
    assert(html.includes(sdk) && html.includes('src="./app.js"'));
    assert(!/(?:src|href)="\//.test(html));
    files["index.html"] = Buffer.from(html);
    files["lab.css"] = Buffer.concat([
      files["lab.css"],
      readFileSync("src/platforms/bilibili/safe-area.css"),
    ]);
    assert(Object.keys(files).length <= 2000);
    for (const file of Object.keys(files))
      assert(
        /^(index\.html|app\.js|(?:lab|game)\.css|art\/(?:thumb\/)?[a-zA-Z0-9_-]+\.webp)$/.test(
          file,
        ),
        file,
      );
  },
  validate(js, _app, { packed, expanded }) {
    assert(packed <= 50 * 1024 ** 2 && expanded <= 50 * 1024 ** 2);
    assert(!/miniToolEnv|rewardAuthor|window\.open\(/.test(js));
    for (const method of [
      "getContainerState",
      "onContainerChange",
      "checkInputSafety",
    ])
      assert(js.includes(method), method);
  },
};
