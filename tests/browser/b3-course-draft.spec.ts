import {test,expect} from "@playwright/test";import {randomBytes} from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
test("local draft course enrolment, teaching, independent attempt, persistence and visual evidence",async({page,request})=>{
 expect((await request.get("/api/course-draft")).status()).toBe(401);
 const name="draftweb_"+randomBytes(4).toString("hex"),password="fictional-draft-pass-2";
 await page.goto("/register");await page.getByLabel("Account name").fill(name);await page.getByLabel("Password",{exact:true}).fill(password);await page.getByRole("button",{name:"Create local account"}).click();await expect(page.getByTestId("recovery-code")).toBeVisible();await page.getByRole("button",{name:"I have saved it"}).click();
 await page.getByRole("link",{name:"Learn",exact:true}).click();
 const course=page.getByRole("article",{name:"French through English — draft course"});
 await course.getByRole("button",{name:"Enrol in local draft"}).click();await expect(course.getByText("Draft enrolment saved.")).toBeVisible();
 await course.getByRole("button",{name:"Study the draft teaching example"}).click();await course.getByLabel("Draft response").fill("hello");await course.getByRole("button",{name:"Check draft response"}).click();await expect(course.getByText("Supported practice: 1",{exact:false})).toBeVisible();
 await course.getByLabel("Draft response").fill("hello");await course.getByRole("button",{name:"Check draft response"}).click();await expect(course.getByText("Draft objectives with an independent correct attempt: 1 of 6")).toBeVisible();
 await page.reload();await expect(course.getByText("Draft objectives with an independent correct attempt: 1 of 6")).toBeVisible();
 await course.getByRole("button",{name:"Next draft activity"}).click();await expect(course.getByRole("heading",{name:"Understand a short greeting"})).toBeVisible();
 for(const [size,width] of [["desktop",1440],["mobile",390]] as const){await page.setViewportSize({width,height:900});await expect(course).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();const results=await new AxeBuilder({page}).include('[aria-labelledby="course-draft-title"]').withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();expect(results.violations).toEqual([]);await course.screenshot({path:"test-results/b3-draft-"+size+".png",animations:"disabled"});}
 await page.getByRole("link",{name:"Settings",exact:true}).click();await page.getByLabel("Confirm password").fill(password);await page.getByRole("button",{name:"Delete account"}).click();await expect(page.getByText("Local preview account deleted.")).toBeVisible();
});
