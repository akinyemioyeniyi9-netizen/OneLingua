// The restricted preview is not the learner service or the local engineering fixture.
import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { fileURLToPath } from "node:url";
const env = process.env;
const forbidden = ["ONELINGUA_FIXTURE_MODE", "ONELINGUA_B2_ACCOUNTS", "FIXTURE_SECRET", "DATABASE_URL", "B2_DATABASE_URL"];
const port = Number(env.PORT);
if (env.ONELINGUA_PREVIEW_MODE !== "restricted" ||
    !/^[a-f0-9]{64}$/.test(env.ONELINGUA_PREVIEW_PASSWORD ?? "") ||
    forbidden.some(key => Boolean(env[key])) ||
    !/^[0-9]+$/.test(env.PORT ?? "") || !Number.isInteger(port) || port < 1024 || port > 65535) {
  console.error("Restricted preview configuration invalid; refusing to listen.");
  process.exit(1);
}
env.NODE_ENV = "production";
env.NEXT_TELEMETRY_DISABLED = "1";
const { default: next } = await import("next");
const app = next({ dev: false, dir: fileURLToPath(new URL("../apps/web", import.meta.url)), hostname: "0.0.0.0", port });
const handle = app.getRequestHandler();
await app.prepare();
const expected = Buffer.from("Basic " + Buffer.from("sponsor:" + env.ONELINGUA_PREVIEW_PASSWORD).toString("base64"));
function allowed(header) {
  if (typeof header !== "string" || header.length !== expected.length) return false;
  const supplied = Buffer.from(header);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
function reply(res, code, text) {
  res.statusCode = code;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.end(text);
}
const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
  // Prevent shared caches from serving protected responses, including Next assets.
  const set = res.setHeader.bind(res);
  res.setHeader = (name, value) => set(name, name.toLowerCase() === "cache-control" ? "private, no-store" : value);
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  if (req.method !== "GET" && req.method !== "HEAD") return reply(res, 405, "Method unavailable");
  if (req.url === "/healthz") return reply(res, 200, "ok");
  if (!allowed(req.headers.authorization)) {
    res.setHeader("WWW-Authenticate", 'Basic realm="OneLingua restricted preview", charset="UTF-8"');
    return reply(res, 401, "Restricted Sponsor preview");
  }
  // Only explicit website pages and their own assets; no APIs or fixture routes.
  const raw = req.url ?? "";
  const path = raw.split("?")[0];
  const image = path === "/_next/image" && new URLSearchParams(raw.slice(path.length+1)).get("url") === "/brand/approved-primary.png";
  const pagePaths = new Set(["/","/discover","/learn","/signin","/register","/recover","/onboarding","/workspace","/settings","/about"]);
  if (!(pagePaths.has(path) || path === "/expression-field.svg" || image || /^\/(?:$|_next\/static\/[A-Za-z0-9_./-]+$|brand\/[A-Za-z0-9_./-]+$|fonts\/[A-Za-z0-9_./-]+$)/.test(path)) ||
      path.includes("..") || path.includes("//")) return reply(res, 404, "Unavailable in restricted preview");
  // Never forward the preview credential to the application.
  delete req.headers.authorization;
  for (const name of Object.keys(req.headers)) {
    if (/^(?:x-middleware-|x-invoke-|x-nextjs-|x-now-route-matches$|x-matched-path$|next-action$)/i.test(name)) delete req.headers[name];
  }
  try { await handle(req, res); } catch {
    if (!res.headersSent) reply(res, 500, "Preview unavailable");
    else res.destroy();
  }
});
server.on("upgrade", (_req, socket) => socket.destroy());
server.listen(port, "0.0.0.0", () => console.log("Restricted preview listening"));
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => server.close(() => process.exit(0)));
