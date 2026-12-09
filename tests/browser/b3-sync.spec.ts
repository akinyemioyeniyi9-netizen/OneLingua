import {test,expect} from "@playwright/test";import {randomBytes} from "node:crypto";
test("B3 local account sync queues while offline and restores across browser contexts",async({page,context,browser,request})=>{
 expect((await request.get("/api/learning")).status()).toBe(401);
 const name="syncweb_"+randomBytes(4).toString("hex"),password="fictional-sync-pass-2";
 await page.goto("/register");await page.getByLabel("Account name").fill(name);await page.getByLabel("Password",{exact:true}).fill(password);await page.getByRole("button",{name:"Create local account"}).click();await expect(page.getByTestId("recovery-code")).toBeVisible();await page.getByRole("button",{name:"I have saved it"}).click();
 await page.getByRole("link",{name:"Learn",exact:true}).click();await expect(page.getByText("Local account records synchronised.")).toBeVisible();
 await context.setOffline(true);
 try{await page.getByLabel("Sync exercise token").selectOption("LUMA-7");await page.getByRole("button",{name:"Queue sync attempt"}).click();await expect(page.getByText("Pending attempts: 1")).toBeVisible();}finally{await context.setOffline(false);}
 await expect(page.getByText("Server records: 1")).toBeVisible({timeout:10000});await expect(page.getByText("Pending attempts: 0")).toBeVisible();
 const other=await browser.newContext({baseURL:"http://127.0.0.1:3000"});
 try{const p=await other.newPage();await p.goto("/signin");await p.getByLabel("Account name").fill(name);await p.getByLabel("Password",{exact:true}).fill(password);await p.getByRole("button",{name:"Sign in",exact:true}).last().click();await expect(p.getByRole("heading",{name:"Make it yours."})).toBeVisible();await p.getByRole("link",{name:"Learn",exact:true}).click();await expect(p.getByText("Server records: 1")).toBeVisible();await p.getByRole("link",{name:"Settings",exact:true}).click();await p.getByLabel("Confirm password").fill(password);await p.getByRole("button",{name:"Delete account"}).click();await expect(p.getByText("Local preview account deleted.")).toBeVisible();}finally{await other.close();}
});
