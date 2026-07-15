import { expect, test } from "@playwright/test";

test("demo-login reaches dashboard with live status and module data", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /start demo/i }).click();
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByText(/SSE open|reconnecting/i)).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole("heading", { name: "Operational Workbench" })).toBeVisible({ timeout: 45000 });
  await page.getByRole("link", { name: /Battery Intelligence/i }).click();
  await expect(page.getByText(/Battery Agent/i)).toBeVisible({ timeout: 45000 });
  await page.getByRole("link", { name: /Digital Twin Center/i }).click();
  await expect(page.getByLabel("Replay scrubber")).toBeVisible({ timeout: 45000 });
  await page.getByRole("link", { name: /Reports/i }).click();
  await page.getByRole("button", { name: /Generate/i }).click();
  await expect(page.getByText(/Status:/i)).toBeVisible({ timeout: 15000 });
});
