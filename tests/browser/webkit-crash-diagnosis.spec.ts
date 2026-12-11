import {test} from "@playwright/test";import {randomBytes} from "node:crypto";
// Diagnosis only (WebKit): two suites crash Playwright's Linux WebKit renderer with a libstdc++
// assertion on reload/navigation. This loads and reloads each page in a fresh tab, signed out and
// signed in, and prints which ones crash (each sequence is also printed as it finishes). It records results and never fails.
test("WebKit renderer crash diagnosis",async({browser,browserName,baseURL})=>{
 test.skip(browserName!=="webkit","WebKit-only diagnosis");test.setTimeout(480000);
 const paths=["/","/about","/discover","/learn","/study","/speak","/settings","/workspace","/journey","/signin"];
 const context=await browser.newContext({baseURL});const results:string[]=[];
 async function probe(label:string,path:string){const p=await context.newPage();let crashed=false;p.on("crash",()=>{crashed=true;});
  try{await p.goto(path);await p.waitForTimeout(800);await p.reload();await p.waitForTimeout(500);await p.goto("/discover");await p.waitForTimeout(300);results.push(label+" "+path+" ok");}
  catch(e){results.push(label+" "+path+" "+(crashed?"CRASH":"error: "+String((e as Error).message).split("\n")[0]));}
  finally{await p.close().catch(()=>{});}}
 for(const path of paths)await probe("anon",path);
 const page=await context.newPage();const name="wk_"+randomBytes(4).toString("hex"),password="local-fictional-pass-1";
 await page.goto("/register");await page.getByLabel("Account name").fill(name);await page.getByLabel("Password",{exact:true}).fill(password);await page.getByRole("button",{name:"Create local account"}).click();await page.getByRole("button",{name:"I have saved it"}).click().catch(()=>{});await page.close();
 for(const path of paths)await probe("signed-in",path);
 // Sequences from the two crashing suites: client-side navigation or history API use, then a full navigation.
 async function seq(label:string,steps:(p:import("@playwright/test").Page)=>Promise<void>){const p=await context.newPage();let crashed=false;p.on("crash",()=>{crashed=true;});
  let line:string;
  try{await Promise.race([steps(p),new Promise((_,reject)=>setTimeout(()=>reject(new Error("no response in 30 s")),30000))]);line=label+" ok";}catch(e){line=label+" "+(crashed?"CRASH":"error: "+String((e as Error).message).split("\n")[0]);}
  results.push(line);console.log("WEBKIT_CRASH_SEQ "+line);await Promise.race([p.close(),new Promise(r=>setTimeout(r,5000))]).catch(()=>{});}
 await seq("navigation-api-present",async p=>{await p.goto("/");results.push("typeof navigation="+await p.evaluate(()=>typeof (window as unknown as {navigation?:unknown}).navigation));});
 await seq("pushState-then-reload",async p=>{await p.goto("/");await p.evaluate(()=>{history.pushState({},"","/learn");history.pushState({},"","/discover");});await p.reload();});
 await seq("replaceState-then-reload",async p=>{await p.goto("/");await p.evaluate(()=>{history.replaceState({},"","/discover");});await p.reload();});
 await seq("client-link-then-reload",async p=>{await p.goto("/discover");await p.getByRole("link",{name:"Learn",exact:true}).click();await p.waitForURL(/\/learn$/);await p.reload();});
 await seq("client-link-back-then-goto",async p=>{await p.goto("/learn");await p.getByRole("link",{name:"Settings",exact:true}).click();await p.waitForURL(/\/settings$/);await p.goBack();await p.goto("/#discover");});
 await seq("pushState-back-then-goto",async p=>{await p.goto("/");await p.evaluate(()=>history.pushState({},"","/learn"));await p.goBack();await p.goto("/discover");});
 await seq("reload-client-link-reload",async p=>{await p.goto("/discover");await p.reload();await p.getByRole("link",{name:"Learn",exact:true}).click();await p.waitForURL(/\/learn$/);await p.reload();});
 await seq("b3-exact-sequence",async p=>{await p.goto("/discover");await p.getByRole("link",{name:"Learn",exact:true}).click();await p.waitForURL(/\/learn$/);await p.reload();await p.getByRole("link",{name:"Settings",exact:true}).click();await p.waitForURL(/\/settings$/);await p.goBack();await p.goto("/#discover");});
 await seq("reload-pushState-reload",async p=>{await p.goto("/");await p.reload();await p.evaluate(()=>history.pushState({},"","/learn"));await p.reload();});
 await seq("reload-pushState-goto",async p=>{await p.goto("/");await p.reload();await p.evaluate(()=>history.pushState({},"","/learn"));await p.goto("/discover");});
 console.log("WEBKIT_CRASH_DIAG "+JSON.stringify(results));
 await context.close();
});
