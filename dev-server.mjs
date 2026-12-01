// 预览用静态服务器（无依赖，Node 18+）。站点本身不需要构建。
// 支持: npm run dev -- --port 7100 --host 127.0.0.1 （或 PORT / HOST 环境变量）
import { createServer } from "node:http";
import { stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));

const args = process.argv.slice(2);
function arg(name, short) {
  const i = args.findIndex((a) => a === `--${name}` || (short && a === `-${short}`));
  return i !== -1 ? args[i + 1] : undefined;
}
const port = Number(arg("port", "p") || process.env.PORT || 7100);
const host = arg("host") || process.env.HOST || "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

createServer(async (req, res) => {
  try {
    const request = new URL(req.url, "http://x");
    if (request.pathname === "/") {
      const entry = request.searchParams.has("v") ? "index-cn.html" : "studio/index.html";
      res.writeHead(302, { location: "/" + entry + request.search }).end();
      return;
    }
    const url = decodeURIComponent(request.pathname);
    let path = normalize(join(root, url));
    if (!path.startsWith(root)) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    if (url.endsWith("/")) path = join(path, "index.html");
    const info = await stat(path);
    if (!info.isFile()) {
      res.writeHead(404).end();
      return;
    }
    const headers = {
      "content-type": MIME[extname(path).toLowerCase()] || "application/octet-stream",
      "cache-control": "no-store",
      "accept-ranges": "bytes",
    };
    let start = 0, end = info.size - 1, status = 200;
    if (req.headers.range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if (match && (match[1] || match[2])) {
        start = match[1] ? Number(match[1]) : Math.max(0, info.size - Number(match[2]));
        if (match[1] && match[2]) end = Math.min(end, Number(match[2]));
      }
      if (!match || (!match[1] && !match[2]) || start > end || !Number.isSafeInteger(start)) {
        res.writeHead(416, { "content-range": "bytes */" + info.size }).end();
        return;
      }
      headers["content-range"] = `bytes ${start}-${end}/${info.size}`;
      status = 206;
    }
    headers["content-length"] = end - start + 1;
    res.writeHead(status, headers);
    if (req.method === "HEAD" || !info.size) { res.end(); return; }
    const stream = createReadStream(path, { start, end });
    res.on("close", () => stream.destroy());
    stream.on("error", () => res.destroy()).pipe(res);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(port, host, () => {
  console.log(`portal-video preview → http://${host}:${port}/studio/`);
});
