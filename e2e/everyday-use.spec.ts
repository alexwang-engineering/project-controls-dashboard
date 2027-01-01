import { expect, test } from "./support/test";
import { importControlledProject } from "./helpers/importProject";

test("brings the edit form into view from the bottom of a register", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await importControlledProject(page);
  await page.getByRole("link", { name: "Key dates", exact: true }).click();
  await page.getByRole("button", { name: /Add 1 imported/ }).click();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.getByRole("button", { name: "Edit A-001" }).click();
  await expect(page.getByRole("heading", { name: "Edit milestone A-001" })).toBeInViewport();
});

test("starts each page at its top and names it in the browser tab", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings and data" })).toBeVisible();
  await expect(page).toHaveTitle("Settings and backup · Project Controls");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  await page.getByRole("link", { name: "Import data", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Import and data quality" })).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page).toHaveTitle("Import data · Project Controls");
});
