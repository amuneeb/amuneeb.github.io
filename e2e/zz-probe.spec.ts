import { test } from "@playwright/test";

for (let i = 0; i < 10; i++) {
  test(`probe ${i}`, async ({ page }) => {
    await page.goto("/career-vault/");
    await page.getByRole("link", { name: "Get in touch", exact: true }).focus();
    await page.keyboard.press("Tab");
    await page.waitForTimeout(1500);
    const before = await page.evaluate(() => scrollY);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(2000);
    const after = await page.evaluate(() => scrollY);
    const focused = await page.evaluate(() => document.activeElement?.tagName);
    console.log("result", before, after, focused);
  });
}
