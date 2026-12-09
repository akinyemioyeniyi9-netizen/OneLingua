import {test,expect} from "@playwright/test";
test("B3 local synthetic pack, offline loaded lesson, persistence and reset",async({page,context})=>{
 await page.goto("/learn");
 await expect(page.getByRole("heading",{name:"Core learning exercise"})).toBeVisible();
 await page.getByRole("button",{name:"Save synthetic practice pack"}).click();
 await expect(page.getByText("Synthetic pack saved to this browser.")).toBeVisible();
 await context.setOffline(true);
 try {
  await page.getByLabel("Recall token").fill("LUMA-7");
  await page.getByRole("button",{name:"Check answer"}).click();
  await expect(page.getByText("Correct token. Attempt saved locally.")).toBeVisible();
  await expect(page.getByText("Independent correct: 1")).toBeVisible();
 }finally{await context.setOffline(false);}
 await page.reload();await expect(page.getByText("Independent correct: 1")).toBeVisible();
 await page.getByRole("button",{name:"Clear local exercise"}).click();
 await expect(page.getByText("Local exercise data cleared.")).toBeVisible();
 await page.reload();await expect(page.getByRole("button",{name:"Save synthetic practice pack"})).toBeVisible();
});
