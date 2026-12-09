import {test,expect} from "@playwright/test";import {Pool} from "pg";import {randomBytes} from "node:crypto";import AxeBuilder from "@axe-core/playwright";
test("B3 local review desk authenticates separate roles, persists drafts and blocks publication",async({browser})=>{
 test.setTimeout(90000);
 const url=process.env.B3_TEST_ADMIN_URL;if(!url)throw Error("Disposable local admin configuration required");const parsed=new URL(url);expect(parsed.hostname).toBe("127.0.0.1");expect(parsed.pathname).toBe("/onelingua");expect(parsed.username).toBe("postgres");
 const admin=new Pool({connectionString:url});const origin="http://127.0.0.1:3000",prefix="desk_"+randomBytes(4).toString("hex"),password="fictional-desk-pass-1";
 const contexts:Awaited<ReturnType<typeof browser.newContext>>[]=[];
 try{
 const users=[];
 for(const role of ["author","reviewer","publisher"] as const){
  const context=await browser.newContext({baseURL:origin,viewport:{width:1440,height:1000},reducedMotion:"reduce"});contexts.push(context);
  const response=await context.request.post("/api/account",{headers:{Origin:origin},data:{action:"register",handle:prefix+"_"+role,password}});expect(response.ok()).toBeTruthy();const data=await response.json();
  await admin.query("INSERT INTO b2.curriculum_roles(account_id,role) VALUES($1,$2)",[data.account.id,role]);
  const page=await context.newPage();await page.goto("/learn");await expect(page.getByRole("heading",{name:"Local curriculum review desk"})).toBeVisible();users.push(page);
 }
 const [author,reviewer,publisher]=users;
 await author.getByLabel("Synthetic lesson title").fill("Synthetic browser review");
 await author.getByLabel("Synthetic teaching text").fill("Remember LUMA-7.");
 await author.getByRole("button",{name:"Create synthetic draft"}).click();
 await expect(author.getByRole("heading",{name:"Synthetic browser review"})).toBeVisible();
 await author.reload();await expect(author.getByRole("heading",{name:"Synthetic browser review"})).toBeVisible();
 await author.getByRole("heading",{name:"Local curriculum review desk"}).scrollIntoViewIfNeeded();
 for(const [size,w,h] of [["desktop",1440,1000],["mobile",390,844]] as const){
  await author.setViewportSize({width:w,height:h});expect(await author.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  const audit=await new AxeBuilder({page:author}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();expect(audit.violations.map(v=>v.id)).toEqual([]);
  await author.screenshot({path:"test-results/b3-curriculum-"+size+".png",fullPage:true});
 }
 await author.getByRole("button",{name:"Submit for review"}).click();await expect(author.getByText(/Revision 2 · in-review/)).toBeVisible();
 await reviewer.getByRole("button",{name:"Refresh review desk"}).click();
 const item=reviewer.getByRole("article").filter({has:reviewer.getByRole("heading",{name:"Synthetic browser review"})});await item.getByRole("button",{name:"Approve synthetic review"}).click();await expect(item.getByText(/Revision 3 · reviewed/)).toBeVisible();
 await publisher.getByRole("button",{name:"Refresh review desk"}).click();
 const pub=publisher.getByRole("article").filter({has:publisher.getByRole("heading",{name:"Synthetic browser review"})});await pub.getByRole("button",{name:"Check publication eligibility"}).click();await expect(publisher.getByText("Publication blocked: no approved language pair or qualified curriculum review.")).toBeVisible();
 }finally{for(const context of contexts){await context.request.post("/api/account",{headers:{Origin:origin},data:{action:"delete",password}}).catch(()=>{});await context.close();}await admin.end();}
});
