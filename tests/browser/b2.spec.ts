import {test,expect} from "@playwright/test";import {webgl2,fullNavigation} from "./capabilities.ts";import AxeBuilder from "@axe-core/playwright";import {randomBytes} from "node:crypto";

 // Evidence only: export compact, exact-build browser captures in the existing CI log.
 // These are rendered screenshots, not a substitute for human visual acceptance.
 const emitVisualEvidence=(label:string,encoded:string)=>{for(let offset=0;offset<encoded.length;offset+=400){console.log("V5_VISUAL_"+label+"_B64:"+encoded.slice(offset,offset+400));}};
 const captureVisualEvidence=async(page:import("@playwright/test").Page,label:string)=>{await page.evaluate(()=>document.fonts.ready);const bytes=await page.screenshot({type:"jpeg",quality:65,fullPage:true});emitVisualEvidence(label,bytes.toString("base64"));};

test("responsive landing, actual artwork fallback, catalogue and independent locale controls",async({page})=>{
 await page.goto("/");await expect(page.getByRole("heading",{level:1})).toContainText("Learn Any Language.");
 await expect(page.locator(".brand img")).toBeVisible();await expect.poll(()=>page.locator(".brand img").evaluate((e:HTMLImageElement)=>e.naturalWidth)).toBeGreaterThan(0);
 await page.goto("/about");if(await webgl2(page)){await expect(page.locator(".hero-art")).toHaveAttribute("data-render","live");await page.locator(".hero-art").scrollIntoViewIfNeeded();const canvas=page.locator(".hero-art canvas");const before=await canvas.evaluate((c:HTMLCanvasElement)=>c.toDataURL());await expect.poll(()=>canvas.evaluate((c:HTMLCanvasElement)=>c.toDataURL()),{timeout:5000}).not.toBe(before);await page.getByRole("button",{name:"Pause art"}).click();await expect(page.getByRole("button",{name:"Resume art"})).toBeVisible();}else await expect(page.locator(".hero-art")).toHaveAttribute("data-render","static");
 await page.goto("/");await page.emulateMedia({colorScheme:"dark"});await page.evaluate(()=>document.fonts.ready);for(const [name,w,h] of [["desktop",1440,1000],["tablet",820,1180],["mobile",390,844]] as const){await page.setViewportSize({width:w,height:h});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:"test-results/b2-"+name+".png",fullPage:true});}
 await page.emulateMedia({colorScheme:"light"});await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:"test-results/b2-light.png",fullPage:true});await page.setViewportSize({width:390,height:844});await page.getByRole("link",{name:"Explore languages"}).click();await expect(page.getByRole("heading",{name:"Find your next language."})).toBeVisible();await page.getByRole("textbox",{name:"Search languages"}).fill("Yorùbá");await expect(page.getByRole("heading",{name:"Yorùbá"})).toBeVisible();
 await page.getByRole("link",{name:"Settings",exact:true}).click();await page.getByLabel("Interface language").selectOption("ar");await expect(page.locator("html")).toHaveAttribute("dir","rtl");await page.getByLabel("Motion").selectOption("reduce");await page.getByLabel("Appearance").selectOption("dark");await page.reload();await expect(page.locator(".ol")).toHaveAttribute("data-motion","reduce");await expect(page.locator("html")).toHaveAttribute("dir","rtl");
 await page.getByLabel("Interface language").selectOption("en");await page.getByRole("link",{name:"OneLingua home"}).click();await expect(page.getByTestId("v5-globe")).toHaveAttribute("data-motion","still");expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 const a=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();expect(a.violations).toEqual([]);
});
test("local account lifecycle, saved onboarding, reload, sign-out and delete",async({page:first,browserName})=>{
 let page=first;
 const name="browser_"+randomBytes(4).toString("hex"),password="local-fictional-pass-1";
 await page.goto("/");await page.getByRole("button",{name:"Begin your journey"}).click();
 await page.getByLabel("Account name").fill(name);await page.getByLabel("Password",{exact:true}).fill(password);await page.getByRole("button",{name:"Create local account"}).click();
 await expect(page.getByRole("heading",{name:"Make it yours."})).toBeVisible();await expect(page.getByTestId("recovery-code")).toBeVisible();await page.getByRole("button",{name:"I have saved it"}).click();
 await page.getByLabel("Instruction language").selectOption("fr");await page.getByLabel("Target language").selectOption("yo");await page.getByLabel("Daily pace").selectOption("15");await page.reload();await expect(page.getByLabel("Daily pace")).toHaveValue("15");await expect(page.getByLabel("Target language")).toHaveValue("yo");await page.getByRole("button",{name:"Save and open workspace"}).click();await expect(page.getByRole("heading",{name:"Keep your world growing."})).toBeVisible();await expect(page.getByText("Instruction: Français · Pre-A1 · 15 minutes daily")).toBeVisible();
 page=await fullNavigation(page,browserName,null);await expect(page.getByText("Instruction: Français · Pre-A1 · 15 minutes daily")).toBeVisible();
 await page.getByRole("button",{name:"Sign out"}).click();await expect(page.getByRole("button",{name:"Sign in"})).toBeVisible();
 await page.getByRole("button",{name:"Sign in"}).click();await page.getByLabel("Account name").fill(name);await page.getByLabel("Password",{exact:true}).fill(password);await page.getByRole("button",{name:"Sign in",exact:true}).last().click();await expect(page.getByRole("heading",{name:"Keep your world growing."})).toBeVisible();
 await page.getByRole("link",{name:"Settings",exact:true}).first().click();await page.getByLabel("Confirm password").fill(password);const deleted=page.waitForResponse(r=>r.url().endsWith("/api/account")&&r.request().method()==="POST"&&r.request().postDataJSON()?.action==="delete");await page.getByRole("button",{name:"Delete account"}).click();expect((await deleted).status()).toBe(200);await expect(page.getByText("Local preview account deleted.")).toBeVisible();
});
test("account mutations reject foreign origin and unauthorized preferences",async({request})=>{const a=await request.post("/api/account",{data:{action:"logout"},headers:{Origin:"https://foreign.example"}});expect(a.status()).toBe(404);const b=await request.get("/api/account");expect(b.status()).toBe(401);});

 test("B2 keyboard entry, navigation focus and history credential clearing",async({page})=>{
 await page.goto("/");await expect(page.locator("html")).toHaveAttribute("dir","ltr");await page.keyboard.press("Tab");await expect(page.getByRole("link",{name:"Skip to content"})).toBeFocused();await page.keyboard.press("Enter");await expect(page.locator("main")).toBeFocused();
 await page.getByRole("link",{name:"Explore languages"}).click();await expect(page.getByRole("heading",{level:1,name:"Find your next language."})).toBeVisible();await expect(page.locator("main")).toBeFocused();
 await page.getByRole("button",{name:"Sign in",exact:true}).click();await page.getByLabel("Password",{exact:true}).fill("fictional-unsent-password");await page.evaluate(()=>window.dispatchEvent(new HashChangeEvent("hashchange")));await expect(page.getByLabel("Password",{exact:true})).toHaveValue("fictional-unsent-password");await page.evaluate(()=>{location.hash="discover";});await expect(page.getByRole("heading",{level:1,name:"Find your next language."})).toBeVisible();await page.goBack();await expect(page.getByLabel("Password",{exact:true})).toHaveValue("");
 });

test("B2 fallback, text scaling, anonymous screen accessibility and reflow",async({page})=>{
 await page.emulateMedia({reducedMotion:"reduce",colorScheme:"dark"});await page.setViewportSize({width:320,height:800});await page.goto("/about");await expect(page.locator(".hero-art")).toHaveAttribute("data-render","static");await expect(page.getByRole("button",{name:"Pause art"})).toHaveCount(0);
 const audit=async()=>{expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();const result=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa","wcag22aa"]).analyze();expect(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);};
 await page.getByRole("link",{name:"Settings",exact:true}).click();await page.getByLabel("Text size").selectOption("extra");await expect.poll(()=>page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize))).toBe(20);await page.getByLabel("Appearance").selectOption("light");await audit();
 await page.getByLabel("Interface language").selectOption("ar");await expect(page.locator("html")).toHaveAttribute("dir","rtl");await audit();await page.getByLabel("Interface language").selectOption("en");await page.getByLabel("Text size").selectOption("normal");
 await page.getByRole("link",{name:"OneLingua home"}).click();await audit();await page.getByRole("link",{name:"Explore languages"}).click();await audit();await page.getByRole("button",{name:"Sign in",exact:true}).click();await audit();await page.getByRole("button",{name:"Recover account"}).click();await audit();await page.getByRole("link",{name:"OneLingua home"}).click();await page.getByRole("button",{name:"Begin your journey"}).click();await audit();
});
test("B2 lab performance sample and graphics unavailable fallback",async({page})=>{
 await page.addInitScript(()=>{const entries:{lcp:number;cls:number;interaction:number}={lcp:0,cls:0,interaction:0};Object.assign(window,{__b2Lab:entries});for(const type of ["largest-contentful-paint","layout-shift","event"]){try{new PerformanceObserver(list=>{for(const entry of list.getEntries()){const e=entry as PerformanceEntry & {value?:number;hadRecentInput?:boolean;interactionId?:number};if(type==="largest-contentful-paint")entries.lcp=e.startTime;if(type==="layout-shift"&&!e.hadRecentInput)entries.cls+=e.value??0;if(type==="event"&&e.interactionId)entries.interaction=Math.max(entries.interaction,e.duration);}}).observe({type,buffered:true,...(type==="event"?{durationThreshold:16}:{})});}catch{}}});
 await page.goto("/about");await expect(page.locator(".hero-art")).toHaveAttribute("data-render",await webgl2(page)?"live":"static");await page.evaluate(()=>document.fonts.ready);await page.getByRole("link",{name:"Explore languages"}).click();await expect(page.getByRole("heading",{name:"Find your next language."})).toBeVisible();await page.waitForTimeout(250);const metrics=await page.evaluate(()=>Reflect.get(window,"__b2Lab"));console.log("B2_LAB_METRICS "+JSON.stringify(metrics));if(await page.evaluate(()=>PerformanceObserver.supportedEntryTypes.includes("largest-contentful-paint")))expect(metrics.lcp).toBeGreaterThan(0);
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;Object.defineProperty(HTMLCanvasElement.prototype,"getContext",{value:function(this:HTMLCanvasElement,type:string,...args:unknown[]){return type==="webgl2"?null:Reflect.apply(original,this,[type,...args]);}});});await page.goto("/about");await expect(page.locator(".hero-art")).toHaveAttribute("data-render","static");await expect(page.getByRole("button",{name:"Pause art"})).toHaveCount(0);await expect(page.getByRole("link",{name:"Explore languages"})).toBeVisible();
});

test("B2 critical authenticated screens, recovery, accessibility and responsive evidence",async({page,request})=>{
 test.setTimeout(150_000);
 await page.emulateMedia({reducedMotion:"reduce",colorScheme:"dark"});await page.setViewportSize({width:390,height:844});await page.goto("/");const name="review_"+randomBytes(4).toString("hex"),password="fictional-review-pass-1",next="fictional-review-pass-2";
 const capture=async(label:string)=>{for(const [size,w,h] of [["desktop",1440,1000],["tablet",820,1180],["mobile",390,844]] as const){await page.setViewportSize({width:w,height:h});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();const a=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa","wcag22aa"]).analyze();expect(a.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);await page.screenshot({path:"test-results/b2-"+label+"-"+size+".png",fullPage:true});}for(const theme of ["dark","light"] as const){await page.emulateMedia({colorScheme:theme});for(const [size,w,h] of [["desktop",1440,1000],["mobile",390,844]] as const){await page.setViewportSize({width:w,height:h});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await captureVisualEvidence(page,"flow-"+label+"-"+theme+"-"+size);}}await page.emulateMedia({colorScheme:"dark"});};
 await page.getByRole("link",{name:"Explore languages"}).click();await capture("discover");await page.getByRole("link",{name:"OneLingua home"}).click();await page.getByRole("button",{name:"Begin your journey"}).click();await capture("register");await page.getByLabel("Account name").fill(name);await page.getByLabel("Password",{exact:true}).fill(password);await page.getByRole("button",{name:"Create local account"}).click();await expect(page.getByTestId("recovery-code")).toBeVisible();const code=(await page.getByTestId("recovery-code").textContent())!;await page.getByRole("button",{name:"I have saved it"}).click();await capture("onboard");await page.getByRole("button",{name:"Save and open workspace"}).click();await expect(page.getByRole("heading",{name:"Keep your world growing."})).toBeVisible();await capture("workspace");await page.getByRole("link",{name:"Settings",exact:true}).first().click();await capture("settings");await page.getByRole("button",{name:"Sign out"}).click();await page.getByRole("button",{name:"Sign in",exact:true}).click();await capture("signin");await page.getByRole("button",{name:"Recover account"}).click();await capture("recover");await page.getByLabel("Account name").fill(name);await page.getByLabel("Recovery code").fill(code);await page.getByLabel("New password").fill(next);await page.getByRole("button",{name:"Reset password"}).click();await expect(page.getByRole("heading",{name:"Keep your world growing."})).toBeVisible();await page.getByRole("button",{name:"I have saved it"}).click();await page.getByRole("link",{name:"Settings",exact:true}).first().click();await page.getByLabel("Confirm password").fill(next);const deleted=page.waitForResponse(r=>r.url().endsWith("/api/account")&&r.request().method()==="POST"&&r.request().postDataJSON()?.action==="delete");await page.getByRole("button",{name:"Delete account"}).click();expect((await deleted).status()).toBe(200);await expect(page.getByText("Local preview account deleted.")).toBeVisible();
 const oversized=await request.post("/api/account",{headers:{Origin:"http://127.0.0.1:3000","Content-Type":"application/json"},data:JSON.stringify({action:"logout",padding:"é".repeat(5000)})});expect(oversized.status()).toBe(413);
});

 test("B3 real website routes, deep links, history and page titles",async({page:first,request,browserName})=>{
 let page=first;
 await page.goto("/discover");await expect(page.getByRole("heading",{name:"Find your next language."})).toBeVisible();await expect(page).toHaveTitle("Discover languages | OneLingua");
 await page.getByRole("link",{name:"Learn",exact:true}).click();await expect(page).toHaveURL(/\/learn$/);await expect(page.getByRole("heading",{name:"Learn your way."})).toBeVisible();
 await page.reload();await expect(page.getByRole("heading",{name:"Learn your way."})).toBeVisible();
 await page.getByRole("link",{name:"Settings",exact:true}).click();await expect(page).toHaveURL(/\/settings$/);await page.goBack();await expect(page.getByRole("heading",{name:"Learn your way."})).toBeVisible();
 page=await fullNavigation(page,browserName,"/#discover");await expect(page).toHaveURL(/\/discover$/);await expect(page.getByRole("heading",{name:"Find your next language."})).toBeVisible();
 await page.getByRole("link",{name:"About OneLingua"}).click();await expect(page).toHaveURL(/\/about$/);await expect(page.getByRole("heading",{name:"One world. Every language."})).toBeVisible();
 expect((await request.get("/not-a-website-page")).status()).toBe(404);
 });

test("V5 homepage, exact mark, self-hosted typography and full draft greeting inventory",async({page})=>{
 await page.emulateMedia({reducedMotion:"reduce",colorScheme:"light"});
 await page.goto("/");
 const mark=page.locator(".header .brand img");await expect.poll(()=>mark.evaluate((e:HTMLImageElement)=>e.naturalWidth)).toBeGreaterThan(0);expect(await mark.getAttribute("src")).toContain("logo-transparent-light.svg");
 await expect(page.getByTestId("v5-feature-grid").locator("article")).toHaveCount(4);
 await expect(page.getByTestId("v5-language-grid").locator(".v5-language")).toHaveCount(5);
 await expect(page.locator(".v5-home-sections>section")).toHaveCount(4);
 const globe=page.getByTestId("v5-globe");await expect(globe).toHaveAttribute("data-motion","still");
 const portraits=globe.locator(".v5-orbit-person img");await expect(portraits).toHaveCount(20);
 await expect.poll(()=>portraits.evaluateAll(nodes=>nodes.every(n=>n.getAttribute("src")?.endsWith("-cutout.svg")))).toBeTruthy();
 await expect.poll(()=>portraits.evaluateAll(nodes=>nodes.every(e=>(e as HTMLImageElement).naturalWidth>0))).toBeTruthy();
 const paths=await portraits.evaluateAll(nodes=>nodes.map(n=>n.getAttribute("src")));expect(new Set(paths).size).toBe(20);
 await expect(globe.locator(".v5-orbit-person[data-front=true]")).toHaveCount(3);
 const separated=await globe.locator(".v5-orbit-person[data-front=true] img").evaluateAll(nodes=>{const boxes=nodes.map(n=>n.getBoundingClientRect()).sort((a,b)=>a.left-b.left);return boxes.every((b,i)=>i===0||b.left>boxes[i-1].right);});expect(separated).toBeTruthy();
 await expect(globe.locator("button")).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Enable microphone signal"})).toHaveCount(0);
 const families=await page.evaluate(async()=>{await document.fonts.load("600 16px Inter");await document.fonts.load("700 16px Montserrat");return {body:getComputedStyle(document.querySelector(".ol")!).fontFamily,heading:getComputedStyle(document.querySelector("h1")!).fontFamily,inter:document.fonts.check("600 16px Inter"),montserrat:document.fonts.check("700 16px Montserrat")};});
 expect(families.body).toContain("Inter");expect(families.heading).toContain("Montserrat");expect(families.inter&&families.montserrat).toBeTruthy();
 await expect(page.getByRole("navigation",{name:"Footer navigation"})).toBeVisible();
 for(const width of [320,390,768,1024,1440]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();}
});
test("V5 local signal permission denial, no automatic microphone or sound",async({page})=>{
 await page.addInitScript(()=>{Reflect.set(window,"__v5MicCalls",0);const md=(window as unknown as {MediaDevices?:{prototype:MediaDevices}}).MediaDevices?.prototype??navigator.mediaDevices;if(md)Object.defineProperty(md,"getUserMedia",{configurable:true,value:async()=>{Reflect.set(window,"__v5MicCalls",Number(Reflect.get(window,"__v5MicCalls"))+1);throw new DOMException("Denied","NotAllowedError");}});});
 await page.emulateMedia({reducedMotion:"no-preference"});await page.goto("/");
 expect(await page.evaluate(()=>Reflect.get(window,"__v5MicCalls"))).toBe(0);
 await page.goto("/about");expect(await page.evaluate(()=>Reflect.get(window,"__v5MicCalls"))).toBe(0);
 await page.getByRole("button",{name:"Enable microphone signal"}).click();
 await expect(page.getByTestId("v5-logo-study").getByRole("status")).toContainText("Microphone permission denied or unavailable.");
 expect(await page.evaluate(()=>Reflect.get(window,"__v5MicCalls"))).toBe(1);
 await expect(page.getByRole("button",{name:"Stop microphone"})).toBeDisabled();
 await page.getByRole("link",{name:"Settings",exact:true}).click();await expect(page.getByRole("button",{name:"Play sound preview"})).toBeDisabled();
 await page.getByLabel("Brand sound").check();const response=page.waitForResponse(r=>r.url().includes("/brand/v5/signature-stereo-candidate.ogg")&&r.ok());await page.getByRole("button",{name:"Play sound preview"}).click();await response;
 await page.getByLabel("Brand sound").uncheck();await expect(page.getByRole("button",{name:"Play sound preview"})).toBeDisabled();
});

test("V5 silent greetings and real private-preview support destinations",async({page})=>{
 await page.addInitScript(()=>{Reflect.set(window,"__v5SpeechCalls",0);if("speechSynthesis" in window)Object.defineProperty(window.speechSynthesis,"speak",{configurable:true,value:()=>{Reflect.set(window,"__v5SpeechCalls",Number(Reflect.get(window,"__v5SpeechCalls"))+1);}});});
 await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
 await expect(page.getByRole("button",{name:"Play local greeting"})).toHaveCount(0);
 await expect(page.getByTestId("v5-globe").locator("button")).toHaveCount(0);
 expect(await page.evaluate(()=>Reflect.get(window,"__v5SpeechCalls"))).toBe(0);
 for(const [label,anchor,title] of [["Preview privacy notice","privacy","Preview privacy notice"],["Preview terms of access","terms","Preview terms of access"],["Copyright and attribution","copyright","Copyright and attribution"],["Cookies and storage","cookies","Cookies and storage"],["Help centre and error reporting","support","Help and support"],["Contact us","contact","Contact us"],["FAQ","v5-faq","Frequently asked questions"],["Accessibility statement","accessibility","Accessibility"]]){
  await page.goto("/");await page.getByRole("navigation",{name:"Footer navigation"}).getByRole("link",{name:label,exact:true}).click();
  await expect(page).toHaveURL(new RegExp("/about#"+anchor+"$"));await expect(page.locator("#"+anchor).getByRole("heading",{name:title,exact:true})).toBeVisible();
 }
});

test("V5 actual 3D ribbon mesh and reduced-motion static fallback",async({page})=>{
 await page.emulateMedia({reducedMotion:"no-preference"});await page.goto("/about");const mesh=page.locator(".v5-ribbon-mesh");if(await webgl2(page)){await expect(mesh).toHaveAttribute("data-render","mesh");await mesh.scrollIntoViewIfNeeded();await page.getByRole("button",{name:"Pause logo motion"}).click();await expect(page.getByRole("button",{name:"Resume logo motion"})).toBeVisible();}await page.emulateMedia({reducedMotion:"reduce"});await expect(mesh).toHaveAttribute("data-render","static");await expect(page.locator(".v5-logo-tilt>img")).toBeVisible();await expect(page.getByRole("button",{name:"Enable microphone signal"})).toBeDisabled();
});

test("V5 cinematic scene synchronises Earth and twenty people, with no hero playback controls",async({page})=>{
 await page.emulateMedia({reducedMotion:"no-preference",colorScheme:"light"});await page.goto("/");
 const globe=page.getByTestId("v5-globe");await expect(globe).toHaveAttribute("data-ready","true");await expect(globe).toHaveAttribute("data-motion","running");
 await expect(globe.locator(".v5-orbit-person")).toHaveCount(20);
 const before=await globe.getAttribute("data-phase");await expect.poll(()=>globe.getAttribute("data-phase")).not.toBe(before);
 const phases=await globe.locator(".v5-orbit-person").evaluateAll(nodes=>nodes.map(n=>Number((n as HTMLElement).style.getPropertyValue("--orbit-x"))));
 expect(phases.every(Number.isFinite)).toBeTruthy();expect(new Set(phases).size).toBeGreaterThan(10);
 expect(Number(await globe.getAttribute("data-front-count"))).toBeGreaterThanOrEqual(2);expect(Number(await globe.getAttribute("data-front-count"))).toBeLessThanOrEqual(3);
 await expect(globe.locator("button,audio,video")).toHaveCount(0);await page.screenshot({path:"test-results/v5-cinematic-light.png",fullPage:true});
 await page.emulateMedia({reducedMotion:"reduce"});await expect(globe).toHaveAttribute("data-motion","still");await expect(globe).toHaveAttribute("data-phase","0.0000");
 for(const [w,h] of [[390,844],[820,1180],[1440,1000]]){await page.setViewportSize({width:w,height:h});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();}
 await page.emulateMedia({colorScheme:"dark"});await page.screenshot({path:"test-results/v5-cinematic-dark.png",fullPage:true});
});

test("V5 shared colour and typography contract on every existing public route",async({page})=>{
 test.setTimeout(150_000);
 const routes=["/","/discover","/learn","/signin","/register","/recover","/onboarding","/workspace","/settings","/about"];
 const primitives={"--v5-teal":"#00B3AE","--v5-coral":"#FF6B6B","--v5-champagne":"#F5B24A","--v5-periwinkle":"#7A6CF5","--v5-navy":"#0B1B3F"};
 await page.emulateMedia({reducedMotion:"reduce",colorScheme:"light"});
 for(const theme of ["light","dark"] as const){
  await page.emulateMedia({colorScheme:theme});
  for(const route of routes){
   await page.goto(route);const root=page.locator(".ol");await expect(root).toBeVisible();
   const values=await root.evaluate((el,keys)=>{const s=getComputedStyle(el);return {primitives:Object.fromEntries(keys.map(k=>[k,s.getPropertyValue(k).trim().toUpperCase()])),body:s.fontFamily,bg:s.backgroundColor,ink:s.color,scheme:s.colorScheme};},Object.keys(primitives));
   expect(values.primitives).toEqual(primitives);expect(values.body).toContain("Inter");expect(values.scheme).toBe(theme);
   expect(values.bg).toBe(theme==="light"?"rgb(247, 249, 254)":"rgb(20, 24, 34)");
   expect(values.ink).toBe(theme==="light"?"rgb(11, 27, 63)":"rgb(247, 249, 254)");
   const heading=page.locator("main h1").first();await expect(heading).toBeVisible();expect(await heading.evaluate(e=>getComputedStyle(e).fontFamily)).toContain("Montserrat");
   for(const width of [320,768,1440]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();}
   if(["/","/discover","/learn","/about"].includes(route)){for(const [size,w,h] of [["desktop",1440,1000],["mobile",390,844]] as const){await page.setViewportSize({width:w,height:h});await captureVisualEvidence(page,(route==="/"?"home":route.slice(1))+"-"+theme+"-"+size);}await page.setViewportSize({width:1440,height:900});}

  }
 }
});

test("V5 all twenty photographic destination tiles use one local atlas in catalogue order",async({page,request})=>{
 const image=await request.get("/brand/v5/destination-atlas.png");expect(image.ok()).toBeTruthy();expect(image.headers()["content-type"]).toContain("image/png");
 await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/discover");const tiles=page.locator(".v5-photographic-destination");await expect(tiles).toHaveCount(20);
 const styles=await tiles.evaluateAll(nodes=>nodes.map(n=>({index:(n as HTMLElement).dataset.destinationIndex,background:getComputedStyle(n).backgroundImage,position:getComputedStyle(n).backgroundPosition,size:getComputedStyle(n).backgroundSize})));expect(styles.map(x=>Number(x.index))).toEqual(Array.from({length:20},(_,i)=>i));expect(new Set(styles.map(x=>x.position)).size).toBe(20);expect(styles.every(x=>x.background.includes("/brand/v5/destination-atlas.png")&&x.size==="500% 400%")).toBeTruthy();
});

 test("V5 compact homepage retains dedicated destinations",async({page})=>{await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");await expect(page.locator(".v5-home-sections>section")).toHaveCount(4);await expect(page.locator(".hero-art,.v5-logo-study,.v5-faq")).toHaveCount(0);await expect(page.locator('a[href="/settings"]')).toHaveCount(0);const footer=page.getByRole("navigation",{name:"Footer navigation"});await expect(footer.getByRole("link",{name:"FAQ",exact:true})).toHaveAttribute("href","/about#v5-faq");await expect(footer.getByRole("link",{name:"Contact us",exact:true})).toHaveAttribute("href","/about#contact");await page.getByRole("link",{name:"Browse language catalogue"}).click();await expect(page.locator(".v5-photographic-destination")).toHaveCount(20);await page.goto("/");await page.getByRole("link",{name:"FAQ",exact:true}).click();await expect(page.locator("#v5-faq")).toBeVisible();await expect(page.locator(".hero-art")).toHaveAttribute("data-render","static");await expect(page.getByRole("button",{name:"Enable microphone signal"})).toBeDisabled();});

 test("V5 transparent source assets have genuine alpha outside their subject",async({page})=>{await page.goto("/");const samples=await page.evaluate(async()=>{const urls=[...document.querySelectorAll<HTMLImageElement>(".v5-orbit-person img")].map(i=>i.src);urls.push("/brand/v5/logo-transparent-light.svg","/brand/v5/logo-transparent-dark.svg");return Promise.all(urls.map(async url=>{const i=new Image();i.src=url;await i.decode();const canvas=document.createElement("canvas");canvas.width=i.naturalWidth;canvas.height=i.naturalHeight;const ctx=canvas.getContext("2d")!;ctx.drawImage(i,0,0);const d=ctx.getImageData(0,0,canvas.width,canvas.height).data;let clear=0,opaque=0;for(let j=3;j<d.length;j+=4){if(d[j]===0)clear++;if(d[j]>=250)opaque++;}return {url,clear:clear/(d.length/4),opaque:opaque/(d.length/4)};}));});expect(samples).toHaveLength(22);expect(samples.every(s=>s.clear>.08&&s.opaque>.15)).toBeTruthy();});

 test("V5 header logo remains visible in both appearances including mobile homepage",async({page})=>{await page.goto("/");for(const width of [390,1440]){await page.setViewportSize({width,height:900});for(const theme of ["dark","light"] as const){await page.emulateMedia({colorScheme:theme,reducedMotion:"reduce"});const brand=page.locator(".header .brand");const img=brand.locator("img");await expect.poll(()=>img.evaluate((e:HTMLImageElement)=>e.naturalWidth)).toBeGreaterThan(0);const style=await brand.evaluate(el=>({background:getComputedStyle(el).backgroundImage,opacity:getComputedStyle(el.querySelector("img")!).opacity,width:el.getBoundingClientRect().width}));expect(style.width).toBeGreaterThan(100);if(theme==="dark"){expect(style.background).toContain("logo-transparent-dark.svg");}else{expect(style.opacity).toBe("1");}}}});

test("V5 visual evidence contact sheets for all original portrait cutouts",async({page})=>{
 await page.emulateMedia({reducedMotion:"reduce",colorScheme:"light"});await page.goto("/");
 const sheets=await page.evaluate(async()=>{const imgs=[...document.querySelectorAll<HTMLImageElement>(".v5-orbit-person img")];await Promise.all(imgs.map(i=>i.decode()));return ["#F7F9FE","#141822"].map(background=>{const canvas=document.createElement("canvas");const cw=240,ch=285;canvas.width=5*cw;canvas.height=4*ch;const ctx=canvas.getContext("2d")!;ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height);imgs.forEach((img,i)=>{const x=(i%5)*cw,y=Math.floor(i/5)*ch;const scale=Math.min((cw-20)/img.naturalWidth,(ch-30)/img.naturalHeight);const w=img.naturalWidth*scale,h=img.naturalHeight*scale;ctx.drawImage(img,x+(cw-w)/2,y+(ch-30-h)/2,w,h);ctx.fillStyle=background==="#F7F9FE"?"#0B1B3F":"#F7F9FE";ctx.font="14px sans-serif";ctx.textAlign="center";ctx.fillText(new URL(img.src).pathname.split("/").pop()||"",x+cw/2,y+ch-10);});return {count:imgs.length,base64:canvas.toDataURL("image/jpeg",0.85).split(",")[1]};});});
 expect(sheets.map(s=>s.count)).toEqual([20,20]);emitVisualEvidence("portraits-light",sheets[0].base64);emitVisualEvidence("portraits-dark",sheets[1].base64);
});
