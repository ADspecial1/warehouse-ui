import { expect, test } from "@playwright/test";

import { apiHelpers, loginAs, uniq } from "./helpers";

test.describe("technician load and unload", () => {
  let touched: string[] = [];
  test.afterEach(async () => {
    await apiHelpers.cleanupLocations(touched);
    touched = [];
  });

  test("load into a free cell makes it occupied, then unload frees it", async ({ page }) => {
    const token = await apiHelpers.token("TECHNICIAN");
    const [free] = await apiHelpers.freeLocations(token);
    touched.push(free);

    await loginAs(page, "TECHNICIAN");

    const pn = uniq("PN-");
    const bc = uniq("BC-");
    await page.getByTestId(`cell-${free}`).click();
    await expect(page.getByTestId("load-submit")).toBeVisible();
    await expect(page.getByTestId("load-destination")).toHaveValue(free);

    await page.getByTestId("load-pallet-number").fill(pn);
    await page.getByTestId("load-barcode").fill(bc);
    await page.getByTestId("load-item-name").fill("E2E widgets");
    await page.getByTestId("load-quantity").fill("12");
    await page.getByTestId("load-submit").click();

    await expect(page.getByTestId("success-snackbar")).toContainText(pn);

    const cell = page.getByTestId(`cell-${free}`);
    await expect(cell).toHaveAttribute("data-state", "occupied", { timeout: 6000 });
    await expect(cell).toContainText(pn);

    // Details panel shows the right data.
    await cell.click();
    await expect(page.getByTestId("pallet-details")).toBeVisible();
    await expect(page.getByTestId("detail-pallet-number")).toHaveText(pn);

    // Unload with confirmation, cell is free again.
    await page.getByTestId("unload-button").click();
    await page.getByTestId("confirm-unload-button").click();
    await expect(cell).toHaveAttribute("data-state", "free", { timeout: 6000 });
  });
});
