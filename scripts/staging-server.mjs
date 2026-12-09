// The restricted preview is not the learner service or the local engineering fixture.
import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { fileURLToPath } from "node:url";
const env = process.env;
const forbidden = ["ONELINGUA_FIXTURE_MODE", "ONELINGUA_B2_ACCOUNTS", "FIXTURE_SECRET", "DATABASE_URL", "B2_DATABASE_URL"];
const sponsorMode=env.ONELINGUA_PREVIEW_MODE==="sponsor";
const sponsorOrigin="https://onelingua-web.onrender.com";
const port = Number(env.PORT);
const sponsorDbValid=()=>{try{const u=new URL(env.ONELINGUA_SPONSOR_DATABASE_URL??"");return u.protocol==="postgresql:"&&/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(u.hostname)&&u.username==="onelingua_app"&&u.pathname==="/onelingua"&&!!u.password&&!u.hash&&(!u.port||u.port==="5432")&&[...u.searchParams.keys()].every(k=>["sslmode","channel_binding"].includes(k));}catch{return false;}};
if ((!sponsorMode&&env.ONELINGUA_PREVIEW_MODE !== "restricted") ||
    (sponsorMode&&(env.ONELINGUA_SPONSOR_ORIGIN!==sponsorOrigin||!sponsorDbValid())) ||
    (!sponsorMode&&Boolean(env.ONELINGUA_SPONSOR_DATABASE_URL)) ||
    !/^[a-f0-9]{64}$/.test(env.ONELINGUA_PREVIEW_PASSWORD ?? "") ||
    forbidden.some(key => Boolean(env[key])) ||
    !/^[0-9]+$/.test(env.PORT ?? "") || !Number.isInteger(port) || port < 1024 || port > 65535) {
  console.error("Restricted preview configuration invalid; refusing to listen.");
  process.exit(1);
}
if(sponsorMode)env.ONELINGUA_SPONSOR_GATEWAY=randomBytes(32).toString("hex");
else delete env.ONELINGUA_SPONSOR_GATEWAY;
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
  const read=req.method==="GET"||req.method==="HEAD";
  if (!read&&(!sponsorMode||req.method!=="POST")) return reply(res,405,"Method unavailable");
  if (req.url === "/healthz"&&read) return reply(res, 200, "ok");
  if (!allowed(req.headers.authorization)) {
    res.setHeader("WWW-Authenticate", 'Basic realm="OneLingua restricted preview", charset="UTF-8"');
    return reply(res, 401, "Restricted Sponsor preview");
  }
  // Only explicit website pages and their own assets; no APIs or fixture routes.
  const raw = req.url ?? "";
  const path = raw.split("?")[0];
  const sponsorApis=new Set(["/api/account","/api/course-draft","/api/learning","/api/curriculum","/api/draft-pdf"]);
  const sponsorApi=sponsorMode&&sponsorApis.has(path);
  const sponsorPack=sponsorMode&&read&&["/engineering/draft/pack","/engineering/draft/pack.js","/engineering/draft/sw.js"].includes(path)&&raw===path;
  if(!read&&(!sponsorApi||path==="/api/draft-pdf"||req.headers.origin!==sponsorOrigin||req.headers["content-type"]?.split(";")[0]!=="application/json"))return reply(res,403,"Mutation unavailable");
  const image = path === "/_next/image" && new URLSearchParams(raw.slice(path.length+1)).get("url") === "/brand/approved-primary.png";
  const pagePaths = new Set(["/","/discover","/learn","/signin","/register","/recover","/onboarding","/workspace","/settings","/about"]);
  if (!(sponsorApi || sponsorPack || pagePaths.has(path) || path === "/expression-field.svg" || image || /^\/(?:$|_next\/static\/[A-Za-z0-9_./-]+$|brand\/[A-Za-z0-9_./-]+$|fonts\/[A-Za-z0-9_./-]+$)/.test(path)) ||
      path.includes("..") || path.includes("//")) return reply(res, 404, "Unavailable in restricted preview");
  // Never forward the preview credential to the application.
  delete req.headers.authorization;
  delete req.headers["x-onelingua-sponsor-gateway"];
  for (const name of Object.keys(req.headers)) {
    if (/^(?:x-middleware-|x-invoke-|x-nextjs-|x-now-route-matches$|x-matched-path$|next-action$)/i.test(name)) delete req.headers[name];
  }
  if(sponsorApi||sponsorPack)req.headers["x-onelingua-sponsor-gateway"]=env.ONELINGUA_SPONSOR_GATEWAY;
  try { await handle(req, res); } catch {
    if (!res.headersSent) reply(res, 500, "Preview unavailable");
    else res.destroy();
  }
});
server.on("upgrade", (_req, socket) => socket.destroy());
server.listen(port, "0.0.0.0", () => console.log("Restricted preview listening"));
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => server.close(() => process.exit(0)));
