import { expect, test } from "@playwright/test";

import { apiHelpers, loginAs } from "./helpers";

test.describe("auditor is read-only", () => {
  test("no load/unload controls, API load is 403, dashboard matches locations", async ({ page }) => {
    const token = await apiHelpers.token("AUDITOR");
    await loginAs(page, "AUDITOR");

    // No global Load button.
    await expect(page.getByTestId("global-load-button")).toHaveCount(0);

    // Occupied cell shows details but offers no Unload.
    const locs = await apiHelpers.locations(token);
    const occupied = locs.find((l) => l.is_occupied);
    expect(occupied).toBeTruthy();
    await page.getByTestId(`cell-${occupied!.code}`).click();
    await expect(page.getByTestId("pallet-details")).toBeVisible();
    await expect(page.getByTestId("unload-button")).toHaveCount(0);

    // A direct API load as auditor is forbidden.
    const [free] = await apiHelpers.freeLocations(token);
    const res = await apiHelpers.load(token, {
      pallet_number: "AUD-1",
      barcode: "AUDBC-1",
      item_name: "nope",
      quantity: 1,
      location_code: free,
    });
    expect(res.status).toBe(403);

    // Dashboard occupied count matches /api/locations/.
    await page.goto("/dashboard");
    await page.getByTestId("stat-occupied").waitFor();
    const statOccupied = Number(await page.getByTestId("stat-occupied").innerText());
    const apiOccupied = await apiHelpers.occupiedCount(token);
    expect(statOccupied).toBe(apiOccupied);
  });
});
