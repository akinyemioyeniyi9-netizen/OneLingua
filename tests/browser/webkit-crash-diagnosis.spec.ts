import {test} from "@playwright/test";import {randomBytes} from "node:crypto";
// Diagnosis only (WebKit): two suites crash Playwright's Linux WebKit renderer with a libstdc++
// assertion on reload/navigation. This loads and reloads each page in a fresh tab, signed out and
// signed in, and prints which ones crash. It records results and never fails.
test("WebKit renderer crash diagnosis",async({browser,browserName,baseURL})=>{
 test.skip(browserName!=="webkit","WebKit-only diagnosis");test.setTimeout(240000);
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
 console.log("WEBKIT_CRASH_DIAG "+JSON.stringify(results));
 await context.close();
});
