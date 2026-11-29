import { expect, test } from "@playwright/test";

import { UI_BASE, apiHelpers, loginAs, uniq } from "./helpers";

test("a load in one session appears in another within 5 seconds", async ({ browser }) => {
  const token = await apiHelpers.token("TECHNICIAN");
  const [free] = await apiHelpers.freeLocations(token);

  const ctxA = await browser.newContext({ baseURL: UI_BASE });
  const ctxB = await browser.newContext({ baseURL: UI_BASE });
  const a = await ctxA.newPage();
  const b = await ctxB.newPage();

  try {
    await loginAs(a, "TECHNICIAN");
    await loginAs(b, "AUDITOR");

    // Session B sees the cell free to begin with.
    await expect(b.getByTestId(`cell-${free}`)).toHaveAttribute("data-state", "free");

    // Session A loads a pallet through the UI.
    const pn = uniq("MS-");
    await a.getByTestId(`cell-${free}`).click();
    await a.getByTestId("load-pallet-number").fill(pn);
    await a.getByTestId("load-barcode").fill(uniq("BC-"));
    await a.getByTestId("load-item-name").fill("multi-session");
    await a.getByTestId("load-quantity").fill("3");
    await a.getByTestId("load-submit").click();
    await expect(a.getByTestId(`cell-${free}`)).toHaveAttribute("data-state", "occupied", {
      timeout: 6000,
    });

    // Session B reflects it within 5 seconds (polling interval is 4s).
    await expect(b.getByTestId(`cell-${free}`)).toHaveAttribute("data-state", "occupied", {
      timeout: 5500,
    });
  } finally {
    await apiHelpers.cleanupLocations([free]);
    await ctxA.close();
    await ctxB.close();
  }
});
