import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("fixture session, locale override, persistent attempt and account isolation",async({page})=>{
 await page.goto("/");await expect(page.getByRole("heading",{name:"OneLingua"})).toBeVisible();
 await page.getByRole("combobox").selectOption("fr");await expect(page.locator("html")).toHaveAttribute("lang","fr");
 await page.reload();await expect(page.getByRole("combobox")).toHaveValue("fr");
 await page.getByRole("combobox").selectOption("en");
 await page.getByRole("button",{name:"Alpha",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Saved attempts"})).toBeVisible();
 const before=await page.locator("li").count();
 await page.getByRole("radio",{name:"TOKEN-B"}).check();
 await page.getByRole("button",{name:"Record attempt"}).click();await expect(page.getByText("Attempt saved.")).toBeVisible();
 await expect(page.locator("li")).toHaveCount(before+1);
 await page.reload();await expect(page.locator("li")).toHaveCount(before+1);
 await page.getByRole("button",{name:"End fixture session"}).click();await page.getByRole("button",{name:"Beta",exact:true}).click();
 await expect(page.getByText("No saved attempts.")).toBeVisible();
 await page.getByRole("button",{name:"Test local storage and GPU"}).click();await expect(page.getByText(/IndexedDB round-trip passed/)).toBeVisible();
 const results=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();expect(results.violations).toEqual([]);
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.screenshot({path:"test-results/b1-mobile.png",fullPage:true});
});
test("mutation without local origin is refused",async({request})=>{
 const response=await request.post("/api/fixture/session",{data:{learner:"alpha"},headers:{Origin:"https://foreign.example"}});
 expect(response.status()).toBe(404);
});
