import { expect, test } from "@playwright/test";

import { apiHelpers, loginAs, uniq } from "./helpers";

test.describe("load failures surface the server error", () => {
  let touched: string[] = [];
  test.afterEach(async () => {
    await apiHelpers.cleanupLocations(touched);
    touched = [];
  });

  test("duplicate pallet number is rejected", async ({ page }) => {
    const token = await apiHelpers.token("TECHNICIAN");
    const free = await apiHelpers.freeLocations(token);
    const [a, b] = free;
    touched.push(a, b);

    const pn = uniq("DUP-");
    const res = await apiHelpers.load(token, {
      pallet_number: pn,
      barcode: uniq("BC-"),
      item_name: "first",
      quantity: 1,
      location_code: a,
    });
    expect(res.status).toBe(201);

    await loginAs(page, "TECHNICIAN");
    await page.getByTestId("global-load-button").click();
    await page.getByTestId("load-pallet-number").fill(pn); // duplicate
    await page.getByTestId("load-barcode").fill(uniq("BC-"));
    await page.getByTestId("load-item-name").fill("second");
    await page.getByTestId("load-quantity").fill("1");
    await page.getByTestId("load-destination").selectOption(b);
    await page.getByTestId("load-submit").click();

    await expect(page.getByTestId("load-error")).toBeVisible();
    await expect(page.getByTestId("load-submit")).toBeVisible(); // dialog stays open
  });

  test("loading into a just-occupied location is rejected", async ({ page }) => {
    const token = await apiHelpers.token("TECHNICIAN");
    const [x] = await apiHelpers.freeLocations(token);
    touched.push(x);

    await loginAs(page, "TECHNICIAN");
    await page.getByTestId("global-load-button").click();
    await page.getByTestId("load-pallet-number").fill(uniq("PN-"));
    await page.getByTestId("load-barcode").fill(uniq("BC-"));
    await page.getByTestId("load-item-name").fill("race");
    await page.getByTestId("load-quantity").fill("1");
    await page.getByTestId("load-destination").selectOption(x);

    // Another operator takes the location first.
    const res = await apiHelpers.load(token, {
      pallet_number: uniq("OTHER-"),
      barcode: uniq("BC-"),
      item_name: "other",
      quantity: 1,
      location_code: x,
    });
    expect(res.status).toBe(201);

    await page.getByTestId("load-submit").click();
    await expect(page.getByTestId("load-error")).toBeVisible();
  });
});
