// Minimal static server with ACAO:* on every response — lets the check engine be
// tested cross-origin without any real hosting. Usage:
//   node tests/serve-fixture.mjs <dir> <port>
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const [, , root, portArg] = process.argv;
if (!root || !portArg) {
  console.error("usage: node tests/serve-fixture.mjs <dir> <port>");
  process.exit(1);
}
const TYPES = { ".json": "application/json", ".js": "text/javascript", ".html": "text/html; charset=utf-8" };

createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "*");
  if (req.method === "OPTIONS") { res.writeHead(204); res.end(); return; }
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  const file = join(root, path === "/" ? "index.html" : path);
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("not found");
  }
}).listen(Number(portArg), () => console.log(`fixture on :${portArg} root=${root}`));
