import { expect, test } from "@playwright/test";

/**
 * Smoke tests that do not require a live Supabase project.
 * Full auth E2E is optional when E2E_* credentials and a migrated project exist.
 */
test.describe("public shell smoke", () => {
  test("login page renders branding and form", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText(/J & J LIM Business Center/i)).toBeVisible();
    await expect(page.getByText(/Basic Web-Based POS/i)).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/^password$/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  });

  test("login form shows client validation for empty submit", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByText(/email is required|valid email/i)).toBeVisible();
  });
});
