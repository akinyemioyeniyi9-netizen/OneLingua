import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {randomBytes} from "node:crypto";

// B4 PR #17 browser checks in the disposable local fixture. No provider is contacted here: these
// prove consent gating, access control, the microphone policy fix and graceful fallback. Genuine
// provider calls are validated by scripts/validate-b4-hybrid-live.mjs and the hosted Sponsor test.
const origin="http://127.0.0.1:3000";

test("B4-DEF-004: microphone is permitted on every entry page of the client-routed site",async({page,request,browserName})=>{
 for(const path of ["/signin","/register","/recover","/about","/","/speak"]){
  const r=await request.get(path);expect(r.headers()["permissions-policy"],path).toBe("camera=(), microphone=(self), geolocation=()");
 }
 // Defect reproduction path: entering at /signin and then using the microphone in the same document.
 await page.goto("/signin");
 const outcome=await page.evaluate(async()=>{try{const s=await navigator.mediaDevices.getUserMedia({audio:true});s.getTracks().forEach(t=>t.stop());return "granted";}catch(e){return (e as DOMException).name;}});
 // Playwright's Linux WebKit has no capture device, so it can only show that the policy does not
 // block the request: a policy block is NotAllowedError, a missing device is NotFound/Overconstrained.
 if(browserName==="webkit")expect(["granted","NotFoundError","OverconstrainedError"]).toContain(outcome);else expect(outcome).toBe("granted");
});

test("B4 hybrid AI endpoints require a session and consent; AI administration requires an administrator",async({request})=>{
 const headers={Origin:origin,"Content-Type":"application/json"};
 const body={action:"converse",target:"fr",instruction:"en",level:"A1",topic:"food",history:[],text:"Bonjour",consent:{version:"b4-external-ai-v1",text:true,audio:false}};
 expect((await request.post("/api/ai",{headers,data:body})).status()).toBe(401);
 expect((await request.get("/api/ai-admin")).status()).toBe(401);
 const handle="ai_"+randomBytes(4).toString("hex"),password=randomBytes(16).toString("hex");
 const reg=await request.post("/api/account",{headers,data:{action:"register",handle,password}});expect(reg.status()).toBe(200);
 // Signed in but not an AI administrator (no ONELINGUA_AI_ADMIN_HANDLES in the fixture).
 const admin=await request.get("/api/ai-admin");expect(admin.status()).toBe(403);
 expect((await request.post("/api/ai-admin",{headers,data:{action:"config",config:{}}})).status()).toBe(403);
 // Without consent nothing is sent to a provider: the server directs the page to the local engine.
 const noConsent=await request.post("/api/ai",{headers,data:{...body,consent:{version:"b4-external-ai-v1",text:false,audio:false}}});
 expect(noConsent.status()).toBe(200);const nc=await noConsent.json();expect(nc.ok).toBe(false);expect(nc.local).toBe("local-qwen3");
 expect(nc.trace.every((t:{outcome:string})=>t.outcome!=="ok"&&t.ms===0)).toBeTruthy();
 // Wrong origin and malformed requests are refused.
 expect((await request.post("/api/ai",{headers:{...headers,Origin:"https://evil.example"},data:body})).status()).toBe(404);
 expect((await request.post("/api/ai",{headers,data:{...body,target:"xx"}})).status()).toBe(400);
 expect((await request.post("/api/ai",{headers,data:{action:"transcribe",language:"fr",audio:"AAAA",consent:body.consent}})).status()).toBe(400);
 await request.post("/api/account",{headers,data:{action:"delete",password}});
});

test("B4 Speak research shows explicit cloud consent and falls back gracefully without a session",async({page,baseURL})=>{
 test.setTimeout(60000);
 let external=0;await page.route("**/*",r=>r.request().url().startsWith(baseURL!)?r.continue():(external++,r.abort()));
 const ai:string[]=[];page.on("request",r=>{if(r.url().includes("/api/ai"))ai.push(r.postData()??"");});
 await page.goto("/engineering/b4-speech?instruction=en&target=es");
 const panel=page.locator("article.b4-cloud-consent");
 await expect(panel.getByRole("heading",{name:"Cloud AI for speaking practice"})).toBeVisible();
 const [text,audio]=[panel.getByRole("checkbox").nth(0),panel.getByRole("checkbox").nth(1)];
 await expect(text).not.toBeChecked();await expect(audio).not.toBeChecked();
 const conv=page.locator("article.b4-conversation");
 await expect(conv.getByRole("button",{name:"Send"})).toBeDisabled();
 await text.check();
 await conv.getByLabel("Your message").fill("Hola, me llamo Ana.");await conv.getByRole("button",{name:"Send"}).click();
 await expect(conv.getByRole("status")).toContainText("Cloud conversation unavailable");
 await expect(conv.getByRole("status")).toContainText("on-device model");
 expect(ai.length).toBeGreaterThan(0);expect(ai.every(b=>JSON.parse(b).consent.text===true&&JSON.parse(b).consent.audio===false)).toBeTruthy();
 await text.uncheck();
 const axe=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa","wcag22aa"]).analyze();
 expect(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
 expect(external).toBe(0);
});
