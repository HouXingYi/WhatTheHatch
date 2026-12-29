import { assetsFor } from "./assets.mjs"; // Serve the two release builds on one origin. No directory listing or repo access.
// npm run play -- 192.168.31.175    (omit the address for loopback only)
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { cards } from "../dist/content.mjs";

const ip = process.argv[2];
const allowed = Object.values(networkInterfaces())
  .flat()
  .some(
    (entry) =>
      entry?.address === ip && entry.family === "IPv4" && !entry.internal,
  );
if (ip && !allowed) throw Error("请指定本机的局域网 IPv4 地址。");
const files = new Set(["app.js", ...assetsFor(cards)]);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webp": "image/webp",
};
const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};
async function serve(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD")
    return res.writeHead(405, { ...headers, Allow: "GET, HEAD" }).end();
  const path = req.url.split("?")[0];
  if (path === "/gallery")
    return res.writeHead(302, { ...headers, Location: "/gallery/" }).end();
  const gallery = path.startsWith("/gallery/");
  const name = path.slice(gallery ? 9 : 1) || "index.html";
  if (!path.startsWith("/") || !files.has(name))
    return res.writeHead(404, headers).end();
  try {
    const bytes = await readFile(join(gallery ? "dist/gallery" : "game", name));
    res.writeHead(200, {
      ...headers,
      "Content-Type": mime[extname(name)],
      "Content-Length": bytes.length,
    });
    res.end(req.method === "HEAD" ? undefined : bytes);
  } catch {
    res.writeHead(404, headers).end();
  }
}
for (const host of ip ? ["127.0.0.1", ip] : ["127.0.0.1"]) {
  createServer(serve).listen(8765, host, () => {
    console.log(
      "http://" + host + ":8765/   http://" + host + ":8765/gallery/",
    );
  });
}
