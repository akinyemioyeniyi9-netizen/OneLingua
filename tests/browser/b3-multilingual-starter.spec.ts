import {test,expect} from "@playwright/test";import {randomBytes} from "node:crypto";
test("local starter can study a non-English directed pair and preserves language and script",async({page})=>{
 const name="starter_"+randomBytes(4).toString("hex"),password="fictional-starter-pass-1";
 await page.goto("/register");await page.getByLabel("Account name").fill(name);await page.getByLabel("Password",{exact:true}).fill(password);await page.getByRole("button",{name:"Create local account"}).click();await expect(page.getByTestId("recovery-code")).toBeVisible();await page.getByRole("button",{name:"I have saved it"}).click();await page.getByRole("link",{name:"Learn",exact:true}).click();
 const box=page.getByRole("article",{name:"Multilingual starter practice"});
 await box.getByLabel("Starter instruction language").selectOption("ja");await box.getByLabel("Starter target language").selectOption("yo");await expect(box.locator('p[lang="ja"]')).toHaveText("こんにちは");await box.getByRole("button",{name:"Show target example"}).click();await expect(box.locator('p[lang="yo"]')).toHaveText("Báwo ni?");
 await box.getByLabel("Starter response").fill("Báwo ni?");await box.getByRole("button",{name:"Check draft example"}).click();await expect(box.getByText("Matches this draft example.")).toBeVisible();
 await box.getByRole("button",{name:"Next expression"}).click();await expect(box.locator('p[lang="ja"]')).toHaveText("ありがとうございます");
 await box.getByLabel("Starter target language").selectOption("ar");await box.getByRole("button",{name:"Show target example"}).click();await expect(box.locator('p[lang="ar"]')).toHaveText("مرحبًا");await expect(box.locator('p[lang="ar"]')).toHaveAttribute("dir","auto");
 await box.getByLabel("Starter target language").selectOption("ja");await expect(box.getByText("Choose different instruction and target languages.")).toBeVisible();
 await page.getByRole("link",{name:"Settings",exact:true}).click();await page.getByLabel("Confirm password").fill(password);await page.getByRole("button",{name:"Delete account"}).click();await expect(page.getByText("Local preview account deleted.")).toBeVisible();
});
