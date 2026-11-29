import { expect, test } from "@playwright/test";

import { CREDENTIALS, loginAs } from "./helpers";

test.describe("auth", () => {
  test("wrong password shows an error", async ({ page }) => {
    await page.goto("/login");
    await page.getByTestId("login-username").fill(CREDENTIALS.ADMIN.username);
    await page.getByTestId("login-password").fill("definitely-wrong-password");
    await page.getByTestId("login-submit").click();
    await expect(page.getByTestId("login-error")).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/login");
  });

  test("technician sees map and shuttle only", async ({ page }) => {
    await loginAs(page, "TECHNICIAN");
    await expect(page.getByTestId("nav-map")).toBeVisible();
    await expect(page.getByTestId("nav-shuttle")).toBeVisible();
    await expect(page.getByTestId("nav-dashboard")).toHaveCount(0);
    await expect(page.getByTestId("nav-users")).toHaveCount(0);
  });

  test("auditor sees dashboard but not users", async ({ page }) => {
    await loginAs(page, "AUDITOR");
    await expect(page.getByTestId("nav-dashboard")).toBeVisible();
    await expect(page.getByTestId("nav-users")).toHaveCount(0);
  });

  test("admin sees dashboard and users", async ({ page }) => {
    await loginAs(page, "ADMIN");
    await expect(page.getByTestId("nav-dashboard")).toBeVisible();
    await expect(page.getByTestId("nav-users")).toBeVisible();
  });
});
