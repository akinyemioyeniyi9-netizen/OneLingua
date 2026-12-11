// Only runs on disposable CI infrastructure. Never point at the hosted database.
import assert from "node:assert/strict";
import {spawn,spawnSync} from "node:child_process";
import {once} from "node:events";
import {randomBytes,randomUUID} from "node:crypto";
import {chromium} from "@playwright/test";
assert.equal(process.env.CI,"true");
assert.match(process.env.ONELINGUA_SPONSOR_DATABASE_URL??"",/^postgresql:\/\/onelingua_app:[^@]+@ep-ci-sponsor\.invalid\.neon\.tech\/onelingua\?sslmode=require$/);
const gate=randomBytes(32).toString("hex");
const env={...process.env,PORT:"10003",ONELINGUA_PREVIEW_MODE:"sponsor",ONELINGUA_PREVIEW_PASSWORD:gate,ONELINGUA_SPONSOR_ORIGIN:"https://onelingua-web.onrender.com"};
for(const key of ["ONELINGUA_FIXTURE_MODE","ONELINGUA_B2_ACCOUNTS","FIXTURE_SECRET","DATABASE_URL","B2_DATABASE_URL"])delete env[key];
const child=spawn(process.execPath,["scripts/staging-server.mjs"],{env,stdio:["ignore","inherit","inherit"]});
const base="http://127.0.0.1:10003",handle="sponsor_test";
const password=randomBytes(24).toString("hex"),nextPassword=randomBytes(24).toString("hex");
const auth="Basic "+Buffer.from("sponsor:"+gate).toString("base64");
let browser;
async function request(path,{body,cookie,account,authenticated=true}={}){
 const headers={...(authenticated?{Authorization:auth}:{}),...(cookie?{Cookie:cookie}:{}),...(account?{"x-learning-account":account}:{}),...(body?{Origin:env.ONELINGUA_SPONSOR_ORIGIN,"Content-Type":"application/json"}:{})};
 return fetch(base+path,{headers,...(body?{method:"POST",body:JSON.stringify(body)}:{})});
}
async function json(path,status,options){const r=await request(path,options);assert.equal(r.status,status,path);return r.json();}
function session(r){
 const header=r.headers.get("set-cookie")??"";
 assert.ok(/;\s*Secure/i.test(header)&&/;\s*HttpOnly/i.test(header)&&/;\s*SameSite=Strict/i.test(header),"hosted session flags");
 return header.split(";")[0];
}
try{
 let ready=false;
 for(let i=0;i<120;i++){if(child.exitCode!==null)throw Error("Gateway exited");try{if((await fetch(base+"/readyz")).status===200){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}
 assert(ready,"TLS database readiness");
 for(const path of ["/","/register","/signin","/learn","/study","/resources","/speak","/assess","/journey","/admin","/api/account","/api/draft-pdf","/engineering/draft/pack"])assert.equal((await request(path,{authenticated:false})).status,401,path);
 assert.equal((await request("/api/account")).status,401);
 const registration=await request("/api/account",{body:{action:"register",handle,password}});
 assert.equal(registration.status,200);const firstCookie=session(registration),created=await registration.json(),id=created.account.id,code=created.recovery;
 assert.equal(created.account.handle,handle);assert.equal(typeof code,"string");
 await json("/api/account",409,{body:{action:"register",handle,password}});
 await json("/api/account",409,{body:{action:"register",handle:"another_test",password}});
 await json("/api/account",401,{body:{action:"login",handle,password:nextPassword}});
 const login=await request("/api/account",{body:{action:"login",handle,password}});
 assert.equal(login.status,200);const cookie=session(login);
 const preferences={...created.account.preferences,completed:true,goal:"travel"};
 const saved=await json("/api/account",200,{cookie,body:{action:"preferences",preferences}});assert.equal(saved.account.preferences.goal,"travel");
 assert.equal((await json("/api/account",200,{cookie})).account.preferences.completed,true);
 const course={courseId:"draft-en-fr-foundations",version:"3"};
 assert.equal((await json("/api/course-draft",200,{cookie,account:id,body:{...course,action:"enrol"}})).status,"enrolled");
 const attempt={...course,action:"attempt",id:randomUUID(),itemId:"greeting",answer:"hello",assisted:false};
 await json("/api/course-draft",401,{cookie,account:randomUUID(),body:attempt});
 assert.equal((await json("/api/course-draft",201,{cookie,account:id,body:attempt})).status,"added");
 assert.equal((await json("/api/course-draft",200,{cookie,account:id,body:attempt})).status,"duplicate");
 assert.equal((await json("/api/course-draft",200,{cookie,account:id})).progress.demonstrated,1);
 const desk=await json("/api/curriculum",200,{cookie,account:id});assert.equal(desk.role,"author");
 const draft=await json("/api/curriculum",200,{cookie,account:id,body:{action:"create",title:"Synthetic CI lesson",teaching:"Remember LUMA-7",token:"LUMA-7"}});
 await json("/api/curriculum",200,{cookie,account:id,body:{action:"submit",id:draft.draft.id,version:1}});
 await json("/api/curriculum",403,{cookie,account:id,body:{action:"approve",id:draft.draft.id,version:2}});
 const pdfQuery="/api/draft-pdf?instruction=en&target=fr&level=Pre-A1&type=";
 assert.equal((await request(pdfQuery+"phrase-guide")).status,401);
 const list=await json(pdfQuery+"list",200,{cookie});assert(list.types.includes("phrase-guide"));assert(list.printable.includes("workbook"));
 const pdf=await request(pdfQuery+"phrase-guide",{cookie});assert.equal(pdf.status,200);assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,5).toString(),"%PDF-");
 // B4 PR #17: hybrid AI service through the real gateway (session, origin and consent enforced server-side).
 const aiConsent=(text,audio=false)=>({version:"b4-external-ai-v1",text,audio});
 const converse={action:"converse",target:"pt",instruction:"en",level:"A1",topic:"greetings",history:[],text:"Olá! Tudo bem?"};
 assert.equal((await request("/api/ai",{authenticated:false,body:{...converse,consent:aiConsent(true)}})).status,401,"gateway auth");
 await json("/api/ai",401,{body:{...converse,consent:aiConsent(true)}});
 const noConsent=await json("/api/ai",200,{cookie,body:{...converse,consent:aiConsent(false)}});assert.equal(noConsent.ok,false);assert.equal(noConsent.local,"local-qwen3");
 const aiAdmin=await json("/api/ai-admin",200,{cookie});assert.equal(aiAdmin.sponsorPreview,true);assert.equal(aiAdmin.config.geminiPermitted,true,"Gemini permitted only in the Sponsor preview");
 for(const k of [process.env.GROQ_API_KEY,process.env.GEMINI_API_KEY].filter(Boolean))assert(!JSON.stringify(aiAdmin).includes(k),"credential exposed by administration API");
 const liveAi=!!(process.env.GROQ_API_KEY&&process.env.GEMINI_API_KEY);
 if(liveAi){
  assert.deepEqual(aiAdmin.credentials,{groq:"configured",gemini:"configured"});
  const started=Date.now(),hosted=await json("/api/ai",200,{cookie,body:{...converse,consent:aiConsent(true)}});
  console.log("B4_HOSTED_AI "+JSON.stringify({action:"converse",ok:hosted.ok,engine:hosted.engine,model:hosted.model,qualified:hosted.qualified,serverMs:hosted.latencyMs,wallMs:Date.now()-started,reply:hosted.result,trace:hosted.trace}));
  assert.equal(hosted.ok,true,"genuine hosted conversation: "+JSON.stringify(hosted.trace));
  const tts=await json("/api/ai",200,{cookie,body:{action:"speak",language:"pt",text:"Olá",curriculum:true,consent:aiConsent(true)}});
  console.log("B4_HOSTED_AI "+JSON.stringify({action:"speak",ok:tts.ok,engine:tts.engine,model:tts.model,serverMs:tts.latencyMs,bytes:tts.ok?tts.result.audio.length:0,trace:tts.trace}));
  if(tts.ok)assert.equal(Buffer.from(tts.result.audio,"base64").subarray(0,4).toString(),"RIFF");
  const after=await json("/api/ai-admin",200,{cookie});assert(after.metrics.some(m=>m.calls>0),"administration metrics recorded");
  assert(after.audit.every(a=>!JSON.stringify(a).includes("Tudo bem")),"no learner content in audit");
 }else console.log("B4_HOSTED_AI_BLOCKED provider secrets not available to this job; hosted provider calls not executed");
 const polish="/api/draft-pdf?instruction=en&target=pl&level=Pre-A1&type=";
 const polishList=await json(polish+"list",200,{cookie});assert(!polishList.types.includes("coursebook"));assert(!polishList.types.includes("assessment-practice"));assert.equal((await request(polish+"coursebook",{cookie})).status,404);
 const [first,second]=await Promise.all([request(polish+"phrase-guide",{cookie}),request(polish+"phrase-guide",{cookie})]);assert.equal(first.status,200);assert.equal(second.status,200);const firstBytes=Buffer.from(await first.arrayBuffer()),secondBytes=Buffer.from(await second.arrayBuffer());assert.deepEqual(firstBytes,secondBytes);assert.equal(firstBytes.subarray(0,5).toString(),"%PDF-");
 const polishWorkbook=await request(polish+"workbook",{cookie});assert.equal(polishWorkbook.status,200);
 for(const bytes of [firstBytes,Buffer.from(await polishWorkbook.arrayBuffer())]){const info=spawnSync("pdfinfo",["-"],{input:bytes,encoding:"utf8"});assert.equal(info.status,0);assert.match(info.stdout,/^Pages:\s+1\s*$/m);const fonts=spawnSync("pdffonts",["-"],{input:bytes,encoding:"utf8"});assert.equal(fonts.status,0);assert.match(fonts.stdout,/SourceSans3/);const images=spawnSync("pdfimages",["-list","-"],{input:bytes,encoding:"utf8"});assert.equal(images.status,0);assert.match(images.stdout,/\bimage\b/);}
 
 const print=await request(pdfQuery+"workbook&format=print",{cookie});assert.equal(print.status,200);assert.match(await print.text(),/OneLingua/);
 // Verify direct downloads for multilingual resources not present in the initial generated set.
 for(const [instruction,target,level,type,ranges,word] of [
  ["ja","ar","A1","phrase-guide",[[12352,40959],[1536,1791]],"OneLingua"],
  ["ko","hi","A1","phrase-guide",[[44032,55215],[2304,2431]],"OneLingua"],
  ["en","sw","A2","reading-collection",[],"Maktaba"],
  ["en","fr","C2","reading-collection",[],"OneLingua"]
 ]){
  const query="/api/draft-pdf?"+new URLSearchParams({instruction,target,level,type:"list"});
  const resources=await json(query,200,{cookie});assert(resources.types.includes(type));
  const response=await request(query.replace("type=list","type="+type),{cookie});
  assert.equal(response.status,200);assert.equal(response.headers.get("content-type"),"application/pdf");
  assert.ok((response.headers.get("content-disposition")??"").startsWith("attachment"));
  const bytes=Buffer.from(await response.arrayBuffer());assert.equal(bytes.subarray(0,5).toString(),"%PDF-");
  const info=spawnSync("pdfinfo",["-"],{input:bytes,encoding:"utf8"});assert.equal(info.status,0);assert.ok(info.stdout.split("\n").some(line=>line.startsWith("Tagged:")&&line.trim().endsWith("yes")));
  const extracted=spawnSync("pdftotext",["-","-"],{input:bytes,encoding:"utf8"});assert.equal(extracted.status,0);assert.ok(extracted.stdout.includes(word));
  const points=Array.from(extracted.stdout,s=>s.codePointAt(0));
  for(const [low,high] of ranges)assert.ok(points.some(cp=>cp>=low&&cp<=high),"Expected script missing from PDF");
 }
 for(const path of ["/engineering/draft/pack","/engineering/draft/pack.js","/engineering/draft/sw.js"]){assert.equal((await request(path)).status,401);assert.equal((await request(path,{cookie})).status,200);}
 browser=await chromium.launch();
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900},httpCredentials:{username:"sponsor",password:gate},reducedMotion:"reduce"});
  try{
   const page=await context.newPage();await page.goto(base+"/register");
   await page.getByRole("button",{name:"Create Sponsor test account"}).waitFor();
   await page.getByRole("button",{name:"Show password"}).click();assert.equal(await page.getByLabel("Password",{exact:true}).getAttribute("type"),"text");
   await page.getByRole("button",{name:"Hide password"}).click();assert.equal(await page.getByLabel("Password",{exact:true}).getAttribute("type"),"password");
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.goto(base+"/signin");await page.getByRole("button",{name:"Sign in",exact:true}).last().waitFor();
   await page.goto(base+"/recover");await page.getByRole("button",{name:"Reset password"}).waitFor();
   const eq=cookie.indexOf("=");await context.addCookies([{name:cookie.slice(0,eq),value:cookie.slice(eq+1),url:base,httpOnly:true,secure:true,sameSite:"Strict"}]);
   await page.goto(base+"/workspace");await page.getByRole("heading",{name:"Your learning space",exact:true}).waitFor();
   // V5 shared theme applies to the actual authenticated learner shell as well.
   await page.emulateMedia({colorScheme:"light",reducedMotion:"reduce"});
   const v5Theme=await page.locator(".ol").evaluate(el=>{const s=getComputedStyle(el);return {teal:s.getPropertyValue("--v5-teal").trim().toUpperCase(),coral:s.getPropertyValue("--v5-coral").trim().toUpperCase(),champagne:s.getPropertyValue("--v5-champagne").trim().toUpperCase(),periwinkle:s.getPropertyValue("--v5-periwinkle").trim().toUpperCase(),navy:s.getPropertyValue("--v5-navy").trim().toUpperCase(),font:s.fontFamily};});
   assert.deepEqual([v5Theme.teal,v5Theme.coral,v5Theme.champagne,v5Theme.periwinkle,v5Theme.navy],["#00B3AE","#FF6B6B","#F5B24A","#7A6CF5","#0B1B3F"]);
   assert.match(v5Theme.font,/Inter/);
   assert.equal(await page.locator(".learner-sidebar").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(11, 27, 63)");

   const navigation=page.getByRole("navigation",{name:width===1440?"Learner navigation":"Mobile learner navigation",exact:true});
   async function visit(name){
    if(width!==1440){await page.getByRole("button",{name:"Open navigation"}).click();await page.getByRole("dialog",{name:"Learner navigation menu"}).waitFor();}
    await navigation.getByRole("link",{name,exact:true}).click();
    if(width===1440)assert.equal(await navigation.getByRole("link",{name,exact:true}).getAttribute("aria-current"),"page");
   }
   if(width===1440){
    const side=page.getByRole("complementary",{name:"Learner sidebar"});
    assert.equal(await navigation.locator("a:not(:has(svg))").count(),0);assert.equal(await side.evaluate(el=>getComputedStyle(el).scrollbarWidth),"thin");assert(await navigation.getByRole("link",{name:"Learn",exact:true}).evaluate(el=>el.getBoundingClientRect().height>=48));
    const before=await side.boundingBox();await page.getByRole("button",{name:"Collapse sidebar"}).click();const after=await side.boundingBox();assert(after.width<before.width);
    await page.getByRole("button",{name:"Expand sidebar"}).click();
   }else{
    await page.getByRole("button",{name:"Open navigation"}).click();await page.getByRole("dialog").waitFor();await page.keyboard.press("Escape");assert.equal(await page.getByRole("dialog").isVisible(),false);
    await page.getByRole("navigation",{name:"Essential navigation"}).waitFor();
   }
   await visit("Learn");await page.getByRole("heading",{name:"French through English — draft course"}).waitFor();
   await page.getByText("Draft objectives with an independent correct attempt: 1 of 85").waitFor();
   await page.getByRole("heading",{name:"Français practice",exact:true}).waitFor();
   assert.equal(await page.getByRole("heading",{name:"Local curriculum review desk"}).count(),0);
   await page.getByLabel("Starter response").fill("unfinished response");
   await visit("Study");await page.getByRole("heading",{name:"Language study"}).waitFor();
   await visit("Resources");await page.getByRole("link",{name:"Draft phrase guide PDF"}).waitFor();
   await visit("Learn");assert.equal(await page.getByLabel("Starter response").inputValue(),"unfinished response");
   await page.goBack();await page.getByRole("heading",{name:"Resource library",exact:true}).waitFor();await page.goForward();await page.getByRole("heading",{name:"Français practice",exact:true}).waitFor();assert.equal(await page.getByLabel("Starter response").inputValue(),"unfinished response");
   const headerBefore=await page.locator(".learner-header").boundingBox();
   await page.locator(".learner-main").evaluate(el=>el.scrollTop=el.scrollHeight);
   const headerAfter=await page.locator(".learner-header").boundingBox();assert.equal(headerBefore.y,headerAfter.y);
   await visit("My Journey");await page.getByRole("heading",{name:"Your French practice record"}).waitFor();
   await visit("Assess");await page.getByRole("heading",{name:"French assessment and transfer"}).waitFor();
   await visit("Curriculum administration");await page.getByRole("heading",{name:"Local curriculum review desk"}).waitFor();
   await page.getByRole("heading",{name:"AI and Speech Intelligence Management"}).waitFor();await page.getByRole("region",{name:"Providers and credentials"}).waitFor();
   await visit("Learn");assert.equal(await page.getByRole("heading",{name:"Local curriculum review desk"}).count(),0);
   // Check the Sponsor's observed mismatch with a real saved Polish preference.
   await json("/api/account",200,{cookie,body:{action:"preferences",preferences:{...preferences,targetLanguage:"pl",level:"A1"}}});
   await page.reload();await page.getByRole("heading",{name:"Polski practice",exact:true}).waitFor();
   assert.equal(await page.getByRole("heading",{name:"French through English — draft course"}).count(),0);
   assert.equal(await page.getByLabel("Starter level").inputValue(),"A1");
   await visit("Resources");await page.getByRole("link",{name:"Draft phrase guide PDF"}).waitFor();
   assert.match(await page.getByRole("link",{name:"Draft phrase guide PDF"}).getAttribute("href"),/target=pl/);
   assert.equal(await page.getByRole("link",{name:"Draft foundations coursebook PDF"}).count(),0);
   if(width===1440){let tries=0;await page.route("**/api/draft-pdf?*type=phrase-guide",async route=>{tries++;if(tries===1){await route.fulfill({status:429,headers:{"Retry-After":"1"},contentType:"application/json",body:JSON.stringify({error:"busy"})});}else await route.continue();});const dl=page.waitForEvent("download");await page.getByRole("link",{name:"Draft phrase guide PDF"}).click();await page.getByRole("progressbar",{name:"Generating PDF"}).waitFor();const downloaded=await dl;assert.equal(downloaded.suggestedFilename(),"draft-en-pl-A1-phrase-guide.pdf");assert(tries>=2);await page.getByText("PDF sent to your browser downloads.").waitFor();await page.unroute("**/api/draft-pdf?*type=phrase-guide");}
   await visit("Speak");await page.getByText("The versioned course, persistent scoring and offline/audio practice",{exact:false}).waitFor();
   // B4 speech research is integrated in the authenticated Speak workspace for every pair, consent-gated.
   await page.getByRole("heading",{name:"Pronunciation, prosody and articulation research"}).waitFor();await page.getByRole("heading",{name:"Open conversation research"}).waitFor();
   assert.equal(await page.getByRole("button",{name:"Send",exact:true}).isDisabled(),true);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(width===1440){
    // B4-DEF-001: the Sponsor UAT journey (English -> Portuguese, Pre-A1, "What does Olá mean?") end to end
    // through this hosted gateway, with the real runtime and model downloaded from their public hosts.
    await json("/api/account",200,{cookie,body:{action:"preferences",preferences:{...preferences,instructionLanguage:"en",targetLanguage:"pt",level:"Pre-A1"}}});
    const workerResponses=[];const onResponse=r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith("/b4/"))workerResponses.push({path:u.pathname,status:r.status(),type:r.headers()["content-type"]});};
    context.on("response",onResponse);
    await page.goto(base+"/speak");
    const tutor=page.locator("article",{has:page.getByRole("heading",{name:"Grounded tutor research"})});
    assert.equal(await tutor.getByRole("button",{name:"Ask local tutor"}).isDisabled(),true,"consent required before any model download");
    await tutor.getByRole("checkbox").check();
    await tutor.getByLabel("Ask about this lesson").fill("What does Olá mean?");
    const started=Date.now();
    await tutor.getByRole("button",{name:"Ask local tutor"}).click();
    await page.waitForFunction(()=>{const s=[...document.querySelectorAll("article")].find(a=>a.querySelector("h2")?.textContent==="Grounded tutor research")?.querySelector('[role="status"]')?.textContent??"";return s&&!s.startsWith("Preparing");},null,{timeout:300000});
    const status=await tutor.getByRole("status").innerText(),metrics=await tutor.locator("p",{hasText:"model load"}).innerText().catch(()=>""),answers=await tutor.locator("li").allInnerTexts();
    console.log("B4_HOSTED_TUTOR_UAT "+JSON.stringify({question:"What does Olá mean?",pair:"en-pt",level:"Pre-A1",status,metrics,answers,workerResponses,wallMs:Date.now()-started}));
    assert.doesNotMatch(status,/unavailable|interrupted|timed out/i,"hosted tutor must not fail: "+status);
    assert.equal(status,"Draft curriculum evidence selected by local semantic inference.");
    assert(answers.some(a=>a.startsWith("Olá — Hello")),"Olá greeting evidence selected: "+JSON.stringify(answers));
    assert.match(metrics,/^(wasm|webgpu) · model load [1-9][0-9]* ms/,"genuine model load measured");
    context.off("response",onResponse);
    if(liveAi){
     // B4 PR #17 hosted UI journey: explicit consent, then a typed turn answered by the cloud route.
     // The gateway accepts mutations only from the deployed Sponsor origin; this local browser runs on
     // 127.0.0.1, so the test presents the deployed origin exactly as Render's browser requests would.
     await page.route("**/api/ai",route=>route.continue({headers:{...route.request().headers(),origin:env.ONELINGUA_SPONSOR_ORIGIN}}));
     const panel=page.locator("article.b4-cloud-consent");await panel.getByRole("checkbox").first().check();
     const conv=page.locator("article.b4-conversation");await conv.getByLabel("Your message").fill("Olá! Eu gosto de café.");
     const t0=Date.now();await conv.getByRole("button",{name:"Send",exact:true}).click();
     await conv.locator("li.b4-partner").first().waitFor({timeout:45000});
     const partner=await conv.locator("li.b4-partner").first().innerText(),meta=await conv.locator("p small").last().innerText().catch(()=>"");
     console.log("B4_HOSTED_AI_UI "+JSON.stringify({partner,meta,wallMs:Date.now()-t0}));
     assert.match(partner+" "+meta,/Groq|Gemini/);await page.unroute("**/api/ai");
    }
   }
   await json("/api/account",200,{cookie,body:{action:"preferences",preferences}});
   await page.goto(base+"/speak");const offlineLink=page.getByRole("link",{name:"Open offline and speech practice"});await offlineLink.waitFor();assert.equal(await offlineLink.getAttribute("target"),"_blank");
   await page.goto(base+"/engineering/draft/pack");
await page.getByRole("heading",{name:"Guided speaking and replay"}).waitFor();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(width===1440){
    await page.getByRole("button",{name:"Download draft pack",exact:true}).click();
    await page.getByText("Draft pack ready.",{exact:true}).waitFor({timeout:15000});
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await context.setOffline(true);try{await page.reload();await page.getByText("Draft pack ready.",{exact:true}).waitFor();}finally{await context.setOffline(false);}
    await page.getByRole("button",{name:"Remove draft pack and pending attempts"}).click();
    await page.getByText("Draft pack and pending attempts removed.").waitFor();
   }
  }finally{await context.close();}
 }
 const reset=await request("/api/account",{body:{action:"recover",handle,code,password:nextPassword}});assert.equal(reset.status,200);const resetCookie=session(reset);
 await json("/api/account",401,{cookie:firstCookie});await json("/api/account",401,{cookie});await json("/api/account",401,{body:{action:"recover",handle,code,password}});
 await json("/api/account",401,{body:{action:"login",handle,password}});
 await json("/api/account",200,{cookie:resetCookie,body:{action:"logout"}});
 await json("/api/account",401,{cookie:resetCookie});
 const finalLogin=await request("/api/account",{body:{action:"login",handle,password:nextPassword}});assert.equal(finalLogin.status,200);const finalCookie=session(finalLogin);
 assert.equal((await json("/api/course-draft",200,{cookie:finalCookie,account:id})).progress.demonstrated,1);
 // Cleanup only the fictional account in the disposable CI database.
 await json("/api/account",200,{cookie:finalCookie,body:{action:"delete",password:nextPassword}});
 await json("/api/account",401,{cookie:finalCookie});
 console.log("HOSTED_SPONSOR_PASS: verified TLS, account lifecycle, persistence, scoring, restricted curriculum author, PDF, protected speech/offline routes, 1440/390 browser rendering");
}finally{await browser?.close();if(child.exitCode===null){child.kill("SIGTERM");await once(child,"exit");}}
