// Local stand-in for the platform's app-storage presign service, so the app
// can run on any machine without the Teamily platform.
//
// It implements the same contract server/_core/storage.ts expects:
//   POST /presign  { op: "put"|"get"|"head"|"delete", path, contentType }
//        Authorization: Bearer <APP_STORAGE_TOKEN>
//        -> { url, path }
//   PUT/GET/HEAD/DELETE /obj/<path>?sig=<token>  (the returned url)
//
// Usage:
//   APP_STORAGE_TOKEN=local-dev-token node scripts/local-storage-server.mjs
//   (listens on PORT_STORAGE, default 4000; files stored in ./local-storage)
import { createServer } from "node:http";
import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile, stat, unlink } from "node:fs/promises";
import path from "node:path";

const PORT = Number(process.env.PORT_STORAGE ?? 4000);
const TOKEN = process.env.APP_STORAGE_TOKEN ?? "local-dev-token";
const ROOT = path.resolve(process.env.LOCAL_STORAGE_DIR ?? "./local-storage");
const BASE = process.env.LOCAL_STORAGE_BASE_URL ?? `http://localhost:${PORT}`;

function safePath(p) {
  const clean = String(p ?? "").replace(/^\/+/, "");
  if (!clean || clean.split("/").some((s) => s === "" || s === "." || s === "..")) return null;
  return clean;
}
function sigFor(p) {
  return createHmac("sha256", TOKEN).update(p).digest("hex").slice(0, 32);
}
function checkSig(p, sig) {
  const want = Buffer.from(sigFor(p));
  const got = Buffer.from(String(sig ?? ""));
  return want.length === got.length && timingSafeEqual(want, got);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}
function json(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", BASE);
    if (req.method === "POST" && url.pathname === "/presign") {
      if (req.headers.authorization !== `Bearer ${TOKEN}`) return json(res, 401, { error: "unauthorized" });
      const body = JSON.parse((await readBody(req)).toString("utf8") || "{}");
      const p = safePath(body.path);
      if (!p) return json(res, 400, { error: "bad path" });
      const op = body.op;
      if (!["put", "get", "head", "delete"].includes(op)) return json(res, 400, { error: "bad op" });
      const target = path.join(ROOT, p);
      if (op === "put") await mkdir(path.dirname(target), { recursive: true });
      if (op === "head" || op === "get" || op === "delete") {
        try {
          await stat(target);
        } catch {
          return json(res, 404, { error: "not found" });
        }
      }
      if (op === "delete") {
        await unlink(target).catch(() => {});
        return json(res, 200, { path: p });
      }
      return json(res, 200, { path: p, url: `${BASE}/obj/${p}?sig=${sigFor(p)}` });
    }

    if (url.pathname.startsWith("/obj/")) {
      const p = safePath(decodeURIComponent(url.pathname.slice("/obj/".length)));
      if (!p || !checkSig(p, url.searchParams.get("sig"))) return json(res, 403, { error: "forbidden" });
      const target = path.join(ROOT, p);
      if (req.method === "PUT") {
        const data = await readBody(req);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, data);
        res.writeHead(200, { "content-type": "application/json" });
        return res.end(JSON.stringify({ ok: true }));
      }
      if (req.method === "GET" || req.method === "HEAD") {
        try {
          const data = await readFile(target);
          res.writeHead(200, { "content-type": "application/octet-stream", "content-length": data.length });
          return res.end(req.method === "HEAD" ? undefined : data);
        } catch {
          return json(res, 404, { error: "not found" });
        }
      }
      return json(res, 405, { error: "method not allowed" });
    }

    json(res, 404, { error: "not found" });
  } catch (e) {
    json(res, 500, { error: String(e?.message ?? e) });
  }
});

server.listen(PORT, () => {
  console.log(`[local-storage] listening on ${BASE} (dir: ${ROOT})`);
});
