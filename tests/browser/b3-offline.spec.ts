import {test,expect} from "@playwright/test";
test("B3 local-only downloadable synthetic pack reopens offline and can be removed",async({page,context,request,browserName})=>{
 const path="/engineering/offline/pack";
 expect((await request.get(path+"?other=1")).status()).toBe(404);
 await page.goto(path);
 await expect(page.getByRole("heading",{name:"Offline engineering pack"})).toBeVisible();
 await page.getByRole("button",{name:"Download offline pack"}).click();
 await expect(page.getByText("Offline pack ready.")).toBeVisible({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:"test-results/b3-offline.png",fullPage:true});
 // Playwright's Linux WebKit fails every navigation while context.setOffline(true) is set, even one a
 // service worker answers ("WebKit encountered an internal error", runs 48858998493 and 48864160959),
 // so offline reopening is verified in Chromium and Firefox and recorded as a manual Safari UAT check.
 if(browserName==="webkit")test.info().annotations.push({type:"limitation",description:"WebKit offline reopen not automatable in Playwright; manual Safari UAT"});
 else{
 await context.setOffline(true);
 try{
 await page.reload();await expect(page.getByRole("heading",{name:"Offline engineering pack"})).toBeVisible();
 await page.getByLabel("Recall token").fill("LUMA-7");await page.getByRole("button",{name:"Check offline answer"}).click();await expect(page.getByText("Correct synthetic token.")).toBeVisible();
 }finally{await context.setOffline(false);}
 }
 await page.getByRole("button",{name:"Remove offline pack"}).click();await expect(page.getByText("Offline pack removed.")).toBeVisible();
 expect(await page.evaluate(async()=>!(await caches.keys()).includes("ol-b3-synthetic-pack-v1"))).toBe(true);
});
