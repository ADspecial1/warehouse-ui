import { expect, test } from "@playwright/test";

import { UI_BASE, loginAs, uniq } from "./helpers";

test.describe("admin manages users", () => {
  test("create a technician, they log in, deactivate them, login then fails", async ({
    page,
    browser,
  }) => {
    await loginAs(page, "ADMIN");
    await page.goto("/users");

    const username = uniq("tech_");
    const password = "E2ePassword12345";

    await page.getByTestId("create-user-button").click();
    await page.getByTestId("new-username").fill(username);
    await page.getByTestId("new-password").fill(password); // role defaults TECHNICIAN
    await page.getByTestId("create-submit").click();
    await expect(page.getByTestId(`user-row-${username}`)).toBeVisible({ timeout: 6000 });

    // New user can log in.
    const ctx1 = await browser.newContext({ baseURL: UI_BASE });
    const p1 = await ctx1.newPage();
    await p1.goto("/login");
    await p1.getByTestId("login-username").fill(username);
    await p1.getByTestId("login-password").fill(password);
    await p1.getByTestId("login-submit").click();
    await p1.waitForURL((url) => url.pathname === "/", { timeout: 10000 });
    await expect(p1.getByTestId("cell-A1")).toBeVisible();
    await ctx1.close();

    // Deactivate them.
    await page.getByTestId(`toggle-active-${username}`).click();
    await page.getByTestId("confirm-toggle-active").click();
    await expect(page.getByTestId(`active-status-${username}`)).toHaveText("Inactive", {
      timeout: 6000,
    });

    // Login now fails.
    const ctx2 = await browser.newContext({ baseURL: UI_BASE });
    const p2 = await ctx2.newPage();
    await p2.goto("/login");
    await p2.getByTestId("login-username").fill(username);
    await p2.getByTestId("login-password").fill(password);
    await p2.getByTestId("login-submit").click();
    await expect(p2.getByTestId("login-error")).toBeVisible();
    await ctx2.close();
  });
});
