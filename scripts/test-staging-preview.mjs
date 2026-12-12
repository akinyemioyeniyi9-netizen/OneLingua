import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
// B4-DEF-001: the three on-device model workers that the hosted Sponsor learner pages load.
const B4_WORKERS = ["/b4/local-tutor-worker.mjs","/b4/speech-worker.mjs","/b4/dialogue-worker.mjs"];
// Raw request so dot segments, double slashes and encodings reach the gateway unnormalised.
const raw = (port, path, headers = {}) => new Promise((ok, fail) => { const r = httpRequest({ host: "127.0.0.1", port, path, headers }, res => { res.resume(); res.on("end", () => ok(res.statusCode)); }); r.on("error", fail); r.end(); });
const env = { ...process.env, PORT: "10001", ONELINGUA_PREVIEW_MODE: "restricted", RENDER: "true" };
for (const key of ["ONELINGUA_FIXTURE_MODE","ONELINGUA_B2_ACCOUNTS","FIXTURE_SECRET","DATABASE_URL","B2_DATABASE_URL","ONELINGUA_PREVIEW_PASSWORD"]) delete env[key];
const launch = (e) => spawn(process.execPath, ["scripts/staging-server.mjs"], { env: e, stdio: ["ignore","inherit","inherit"] });
const password = randomBytes(32).toString("hex");
for (const bad of [env, { ...env, ONELINGUA_PREVIEW_PASSWORD: password, ONELINGUA_FIXTURE_MODE: "local" }, { ...env, ONELINGUA_PREVIEW_PASSWORD: password, DATABASE_URL: "postgresql://invalid" }]) {
  const child = launch(bad);
  const [code] = await once(child, "exit");
  assert.equal(code, 1, "misconfigured preview must fail closed");
}
const child = launch({ ...env, ONELINGUA_PREVIEW_PASSWORD: password });
const origin = "http://127.0.0.1:10001";
const auth = { Authorization: "Basic " + Buffer.from("sponsor:" + password).toString("base64") };
let browser;
try {
  let ready = false;
  for (let i=0; i<100; i++) {
    if (child.exitCode !== null) throw Error("Preview exited before readiness");
    try { if ((await fetch(origin+"/healthz")).status === 200) { ready = true; break; } } catch {}
    await new Promise(r => setTimeout(r, 250));
  }
  assert(ready, "health endpoint ready");
  const anonymous = await fetch(origin);
  assert.equal(anonymous.status, 401);
  assert.match(anonymous.headers.get("www-authenticate") ?? "", /Basic/);
  assert.equal((await fetch(origin, { headers: { Authorization: "Basic " + Buffer.from("sponsor:wrong").toString("base64") } })).status, 401);
  for (const path of ["/api/ai","/api/ai-admin","/api/account","/api/learning","/api/course-draft","/api/draft-pdf?instruction=en&target=fr&level=Pre-A1&type=phrase-guide","/engineering/draft/pack","/engineering/draft/pack.js","/engineering/draft/sw.js","/api/curriculum","/engineering/offline/pack","/engineering/offline/sw.js","/engineering/offline/pack.js","/api/fixture/session","/api/fixture/attempts","/engineering/fixture","/%61pi/account","/_next/data/private/engineering/fixture.json","/_next/image?url=%2Fapi%2Faccount&w=256&q=75"]) {
    assert.equal((await fetch(origin+path,{headers:auth})).status, 404, path);
    assert.equal((await fetch(origin+path,{headers:auth,method:"POST"})).status, 405, path+" mutation");
  }
  for (const path of B4_WORKERS) {
    assert.equal((await fetch(origin+path)).status, 401, path+" requires authentication");
    assert.equal((await fetch(origin+path,{headers:auth})).status, 404, path+" is not exposed outside Sponsor mode");
  }
  for (const path of ["/discover","/learn","/signin","/register","/recover","/onboarding","/workspace","/settings","/about"]) {
    assert.equal((await fetch(origin+path)).status,401,path+" requires authentication");
    const result=await fetch(origin+path,{headers:auth});
    assert.equal(result.status,200,path);
    assert.match(result.headers.get("cache-control")??"",/no-store/);
    assert.match(result.headers.get("x-robots-tag")??"",/noindex/);
    assert.equal((await fetch(origin+path,{headers:auth,method:"POST"})).status,405);
  }
  for(const path of ["/courses/french","/unknown","/discover/extra","/%64iscover"]) assert.equal((await fetch(origin+path,{headers:auth})).status,404,path);
  assert.equal((await fetch(origin+"/expression-field.svg")).status,401,"art fallback requires authentication");
  const artwork=await fetch(origin+"/expression-field.svg",{headers:auth});
  assert.equal(artwork.status,200,"approved fallback asset must be served");
  assert.match(artwork.headers.get("content-type")??"",/image\/svg\+xml/);
  assert.match(artwork.headers.get("cache-control")??"",/no-store/);
  assert.match(await artwork.text(),/<svg\b/);
  for(const path of ["/expression-field.svg/extra","/%65xpression-field.svg","/other.svg"])assert.equal((await fetch(origin+path,{headers:auth})).status,404,path);
  assert.equal((await fetch(origin+"/expression-field.svg",{headers:auth,method:"POST"})).status,405);
  const home = await fetch(origin,{headers:auth});
  assert.equal(home.status, 200);
  assert.match(home.headers.get("cache-control") ?? "", /no-store/);
  assert.match(await home.text(), /OneLingua/);
  const injected = await fetch(origin,{headers:{...auth,"x-invoke-path":"/engineering/fixture","x-middleware-rewrite":"/api/account","x-matched-path":"/api/account"}});
  assert.equal(injected.status,200);
  assert.match(await injected.text(),/OneLingua/);
  browser = await chromium.launch();
  for (const width of [1440,390]) {
    const context = await browser.newContext({ viewport: {width,height:900}, httpCredentials:{username:"sponsor",password}, reducedMotion:"reduce" });
    try {
      const page = await context.newPage();
      await page.goto(origin);
      await page.getByRole("heading",{level:1}).waitFor();
      assert.match(await page.getByRole("heading",{level:1}).innerText(),/Learn Any Language\./);
      await page.locator(".brand img").waitFor();
      await page.waitForFunction(() => document.querySelector(".brand img")?.naturalWidth > 0);
      await page.waitForFunction(() => document.querySelector('[data-testid="v5-globe"]')?.getAttribute("data-motion") === "still");
      assert.equal(await page.locator(".hero-art").count(),0,"Expression Field is no longer on the homepage");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.goto(origin+"/about");
      await page.waitForFunction(() => document.querySelector(".hero-art")?.getAttribute("data-render") === "static");
      await page.waitForFunction(() => document.querySelector(".art-fallback")?.naturalWidth > 0);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.goto(origin);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.getByRole("link",{name:"Explore languages"}).click();
      await page.getByRole("heading",{name:"Find your next language."}).waitFor();
      assert.equal(new URL(page.url()).pathname,"/discover");
      await page.reload();
      await page.getByRole("heading",{name:"Find your next language."}).waitFor();
      await page.goto(origin+"/learn");
      await page.getByRole("heading",{name:"Learn your way."}).waitFor();
      assert.equal(await page.getByRole("heading",{name:"Core learning exercise"}).count(),0,"local engineering exercise must not appear on hosted preview");
      assert.equal(await page.getByRole("heading",{name:"Local curriculum review desk"}).count(),0);
      assert.equal(await page.getByRole("heading",{name:"French through English — draft course"}).count(),0);
      await page.getByRole("heading",{name:"French foundations — Pre-A1 and A1"}).waitFor();
      await page.getByRole("heading",{name:"Multilingual starter practice"}).waitFor();
      await page.getByLabel("Foundations response").fill("hello");
      await page.getByRole("button",{name:"Check foundations response"}).click();
      await page.getByText("Bonjour is a common greeting.",{exact:true}).waitFor();
      await page.getByRole("button",{name:"Next activity",exact:true}).click();
      await page.getByRole("heading",{name:"Understand a short greeting"}).waitFor();
      await page.getByLabel("Starter instruction language").selectOption("en");
      await page.getByLabel("Starter target language").selectOption("fr");
      await page.getByLabel("Starter level").selectOption("A2");
      await page.getByTestId("active-reading-passage").waitFor();
      assert.equal(await page.getByRole("link",{name:"Draft phrase guide PDF"}).count(),0);
      assert.equal(await page.getByRole("link",{name:"Open offline engineering pack"}).count(),0);
      await page.goto(origin+"/#register");
      await page.getByText("Account registration and authentication are unavailable outside the enabled local preview.").waitFor();
      assert.equal(await page.locator('input[type="password"]').count(),0);
      const asset = await page.locator(".brand img").getAttribute("src");
      assert(asset);
      assert.equal((await fetch(new URL(asset,origin))).status,401,"asset requires authorization");
    } finally { await context.close(); }
  }
  console.log("PREVIEW_PASS: fail closed, auth, health, protected assets, disabled APIs, 1440/390 browser journeys");
} finally {
  await browser?.close();
  if (child.exitCode === null) child.kill("SIGTERM");
}

 
// Exercise the hosted gateway without contacting a database. Invalid handle and
// cross-origin tests must be rejected before any connection is opened.
const sponsorOrigin="https://onelingua-web.onrender.com";
const hostedEnv={...env,PORT:"10002",ONELINGUA_PREVIEW_MODE:"sponsor",ONELINGUA_PREVIEW_PASSWORD:password,ONELINGUA_SPONSOR_ORIGIN:sponsorOrigin,ONELINGUA_SPONSOR_DATABASE_URL:"postgresql://onelingua_app:unused@ep-test.invalid.neon.tech/onelingua?sslmode=require"};
const hosted=launch(hostedEnv);
const localHosted="http://127.0.0.1:10002";
try{
 let ready=false;
 for(let i=0;i<100;i++){if(hosted.exitCode!==null)throw Error("Sponsor gateway exited");try{if((await fetch(localHosted+"/healthz")).status===200){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}
 assert(ready,"Sponsor gateway readiness");
 for(const path of ["/","/signin","/register","/learn","/workspace","/api/account","/api/course-draft","/api/curriculum","/api/draft-pdf","/expression-field.svg"])assert.equal((await fetch(localHosted+path)).status,401,path+" private");
 const login=JSON.stringify({action:"login",handle:"not_sponsor",password:"test-only-password"});
 const mutation=(origin,headers={})=>({method:"POST",headers:{...auth,Origin:origin,"Content-Type":"application/json",...headers},body:login});
 assert.equal((await fetch(localHosted+"/api/account",mutation("https://evil.test"))).status,403);
 assert.equal((await fetch(localHosted+"/api/account",{method:"POST",headers:{Origin:sponsorOrigin,"Content-Type":"application/json","x-onelingua-sponsor-gateway":"a".repeat(64)},body:login})).status,401);
 assert.equal((await fetch(localHosted+"/api/account",mutation(sponsorOrigin,{"x-onelingua-sponsor-gateway":"forged"}))).status,401,"gateway replaces injected proof and rejects other identity");
 assert.equal((await fetch(localHosted+"/api/account",{...mutation(sponsorOrigin),body:JSON.stringify({action:"register",handle:"not_sponsor",password:"test-only-password"})})).status,409);
 // B4 PR #17: AI endpoints are private, origin-checked and need an account session behind the gateway.
 for(const path of ["/api/ai","/api/ai-admin"]){
  assert.equal((await fetch(localHosted+path)).status,401,path+" anonymous");
  assert.equal((await fetch(localHosted+path,{...mutation("https://evil.test"),body:"{}"})).status,403,path+" cross-origin");
  assert.equal((await fetch(localHosted+path,{method:"POST",headers:{...auth,Origin:sponsorOrigin,"Content-Type":"text/plain"},body:"{}"})).status,403,path+" non-JSON");
  assert.equal((await fetch(localHosted+path,{...mutation(sponsorOrigin),body:JSON.stringify({action:"converse"})})).status,401,path+" session required");
  assert.equal((await fetch(localHosted+path+"?x=1",{headers:auth})).status,path==="/api/ai"?405:401,path+" GET");
 }
 console.log("B4_AI_GATEWAY_PASS");
 assert.equal((await fetch(localHosted+"/api/fixture/session",{headers:auth})).status,404);
 for(const path of ["/engineering/draft/pack","/engineering/draft/pack.js","/engineering/draft/sw.js"]){assert.equal((await fetch(localHosted+path)).status,401);assert.equal((await fetch(localHosted+path,{headers:auth})).status,401,"account session also required");}
 assert.equal((await fetch(localHosted+"/register",{headers:auth})).status,200);
 const pageBody=await (await fetch(localHosted+"/register",{headers:auth})).text();
 assert.match(pageBody,/Private Sponsor testing/);
 // B4-DEF-001 regression: authorised Sponsor requests receive the exact worker as JavaScript;
 // everything else around those paths stays closed.
 for(const path of B4_WORKERS){
  const anonymous=await fetch(localHosted+path);
  assert.equal(anonymous.status,401,path+" anonymous");
  assert.doesNotMatch(await anonymous.text(),/RUNTIME_URL|import\(/,path+" no source to anonymous callers");
  assert.equal((await fetch(localHosted+path,{headers:{Authorization:"Basic "+Buffer.from("sponsor:"+"0".repeat(64)).toString("base64")}})).status,401,path+" wrong password");
  const served=await fetch(localHosted+path,{headers:auth});
  assert.equal(served.status,200,path+" authorised");
  assert.equal(served.headers.get("content-type"),"text/javascript; charset=utf-8",path+" JavaScript MIME");
  assert.equal(served.headers.get("x-content-type-options"),"nosniff",path);
  assert.match(served.headers.get("cache-control")??"",/no-store/,path);
  assert.match(served.headers.get("x-robots-tag")??"",/noindex/,path);
  assert.equal(await served.text(),readFileSync("apps/web/public"+path,"utf8"),path+" exact shipped worker");
  const head=await fetch(localHosted+path,{method:"HEAD",headers:auth});
  assert.equal(head.status,200,path+" HEAD");assert.equal(head.headers.get("content-type"),"text/javascript; charset=utf-8");
  assert.equal((await fetch(localHosted+path,{method:"POST",headers:{...auth,Origin:sponsorOrigin,"Content-Type":"application/json"},body:"{}"})).status,403,path+" mutation");
  assert.equal((await fetch(localHosted+path,{method:"PUT",headers:auth})).status,405,path+" PUT");
  assert.equal((await fetch(localHosted+path+"?v=1",{headers:auth})).status,404,path+" query string");
 }
 for(const path of ["/b4","/b4/","/b4/other-worker.mjs","/b4/local-tutor-worker.js","/B4/speech-worker.mjs","/b4/speech-worker.mjs/","/b4/%6Cocal-tutor-worker.mjs","/b4/../b4/speech-worker.mjs","/b4//dialogue-worker.mjs","/b4/./speech-worker.mjs","/x/../b4/speech-worker.mjs"])
  assert.equal(await raw(10002,path,auth),404,path+" outside exact allowlist");
 for(const path of B4_WORKERS)assert.equal(await raw(10002,path,{}),401,path+" raw anonymous");
 // Real browser: each worker must start as a module under Basic auth. The CDN runtime is blocked
 // here so this stays a fast access-control test; it must fail at the *runtime* stage, proving the
 // script itself loaded and executed. Genuine inference through the gateway: test-hosted-b4-workers.mjs.
 const workerBrowser=await chromium.launch();
 try{
  const context=await workerBrowser.newContext({httpCredentials:{username:"sponsor",password}});
  await context.route("https://cdn.jsdelivr.net/**",route=>route.abort());
  const page=await context.newPage();
  await page.goto(localHosted+"/register");
  for(const path of B4_WORKERS){
   const result=await page.evaluate(path=>new Promise(ok=>{const w=new Worker(path,{type:"module"});const t=setTimeout(()=>ok({kind:"timeout"}),20000);
    w.onmessage=e=>{clearTimeout(t);w.terminate();ok(e.data);};w.onerror=e=>{clearTimeout(t);w.terminate();ok({kind:"script-error",message:String(e.message??"")});};w.postMessage({kind:"init"});}),path);
   assert.equal(result.kind,"error",path+" worker executed: "+JSON.stringify(result));
   assert.equal(result.stage,"runtime",path+" staged runtime diagnostic: "+JSON.stringify(result));
  }
  const missing=await page.evaluate(()=>new Promise(ok=>{const w=new Worker("/b4/missing-worker.mjs",{type:"module"});w.onerror=async()=>{w.terminate();const r=await fetch("/b4/missing-worker.mjs",{method:"HEAD",cache:"no-store"});ok({status:r.status,type:r.headers.get("content-type")});};w.onmessage=()=>ok({status:0});}));
  assert.equal(missing.status,404,"unknown worker stays blocked and the probe sees the status");
  assert.match(missing.type??"",/text\/plain/);
  await context.close();
 }finally{await workerBrowser.close();}
 console.log("B4_WORKER_GATEWAY_PASS: 3 workers served to authorised Sponsor requests as text/javascript, executed as module workers in Chromium; anonymous, wrong-password, mutation, query, traversal, encoding and non-Sponsor requests refused");
 console.log("SPONSOR_GATEWAY_PASS: private routes, cross-origin rejection, proof replacement and single identity");
}finally{if(hosted.exitCode===null){hosted.kill("SIGTERM");await once(hosted,"exit");}}
