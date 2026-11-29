import { expect, test } from "@playwright/test";

import { loginAs } from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

test("map renders all 25 cells without horizontal scrolling on mobile", async ({ page }) => {
  await loginAs(page, "TECHNICIAN");

  await expect(page.locator('[data-testid^="cell-"]')).toHaveCount(25);

  const { scrollW, clientW } = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  }));
  expect(scrollW).toBeLessThanOrEqual(clientW + 1);
});
