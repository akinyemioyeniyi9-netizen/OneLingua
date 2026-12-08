import {test,expect} from "@playwright/test";import AxeBuilder from "@axe-core/playwright";import {randomBytes} from "node:crypto";
test("responsive landing, actual artwork fallback, catalogue and independent locale controls",async({page})=>{
 await page.goto("/");await expect(page.getByRole("heading",{level:1})).toContainText("One world.");
 await expect(page.locator(".brand img")).toBeVisible();expect(await page.locator(".brand img").evaluate((e:HTMLImageElement)=>e.naturalWidth)).toBeGreaterThan(0);
 await expect(page.getByRole("button",{name:"Pause art"})).toBeVisible();await page.getByRole("button",{name:"Pause art"}).click();await expect(page.getByRole("button",{name:"Resume art"})).toBeVisible();
 for(const [name,w,h] of [["desktop",1440,1000],["tablet",820,1180],["mobile",390,844]] as const){await page.setViewportSize({width:w,height:h});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:"test-results/b2-"+name+".png",fullPage:true});}
 await page.getByRole("link",{name:"Explore languages"}).click();await expect(page.getByRole("heading",{name:"Find your next language."})).toBeVisible();await page.getByRole("textbox",{name:"Search languages"}).fill("Yorùbá");await expect(page.getByRole("heading",{name:"Yorùbá"})).toBeVisible();
 await page.getByRole("link",{name:"Settings"}).click();await page.getByLabel("Interface language").selectOption("ar");await expect(page.locator("html")).toHaveAttribute("dir","rtl");await page.getByLabel("Motion").selectOption("reduce");await page.getByLabel("Appearance").selectOption("dark");await page.reload();await expect(page.locator(".ol")).toHaveAttribute("data-motion","reduce");await expect(page.locator("html")).toHaveAttribute("dir","rtl");
 await page.getByLabel("Interface language").selectOption("en");await page.getByRole("link",{name:"OneLingua home"}).click();await expect(page.getByText("Still artwork")).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 const a=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();expect(a.violations).toEqual([]);
});
test("local account lifecycle, saved onboarding, reload, sign-out and delete",async({page})=>{
 const name="browser_"+randomBytes(4).toString("hex"),password="local-fictional-pass-1";
 await page.goto("/");await page.getByRole("button",{name:"Begin your journey"}).click();
 await page.getByLabel("Account name").fill(name);await page.getByLabel("Password",{exact:true}).fill(password);await page.getByRole("button",{name:"Create local account"}).click();
 await expect(page.getByRole("heading",{name:"Make it yours."})).toBeVisible();await expect(page.getByTestId("recovery-code")).toBeVisible();await page.getByRole("button",{name:"I have saved it"}).click();
 await page.getByLabel("Instruction language").selectOption("fr");await page.getByLabel("Target language").selectOption("yo");await page.getByLabel("Daily pace").selectOption("15");await page.getByRole("button",{name:"Save and open workspace"}).click();await expect(page.getByRole("heading",{name:"Keep your world growing."})).toBeVisible();await expect(page.getByText("Instruction: Français · Pre-A1 · 15 minutes daily")).toBeVisible();
 await page.reload();await expect(page.getByText("Instruction: Français · Pre-A1 · 15 minutes daily")).toBeVisible();
 await page.getByRole("button",{name:"Sign out"}).click();await expect(page.getByRole("button",{name:"Sign in"})).toBeVisible();
 await page.getByRole("button",{name:"Sign in"}).click();await page.getByLabel("Account name").fill(name);await page.getByLabel("Password",{exact:true}).fill(password);await page.getByRole("button",{name:"Sign in",exact:true}).last().click();await expect(page.getByRole("heading",{name:"Keep your world growing."})).toBeVisible();
 await page.getByRole("link",{name:"Settings",exact:true}).first().click();await page.getByLabel("Confirm password").fill(password);await page.getByRole("button",{name:"Delete account"}).click();await expect(page.getByText("Local preview account deleted.")).toBeVisible();
});
test("account mutations reject foreign origin and unauthorized preferences",async({request})=>{const a=await request.post("/api/account",{data:{action:"logout"},headers:{Origin:"https://foreign.example"}});expect(a.status()).toBe(404);const b=await request.get("/api/account");expect(b.status()).toBe(401);});
