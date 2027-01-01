import { readFileSync } from "node:fs";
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
  // The page scrolls smoothly, so without "instant" it would not have moved yet.
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  await page.getByRole("link", { name: "Import data", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Import and data quality" })).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page).toHaveTitle("Import data · Project Controls");
});

test("never asks for an import while the saved project is still opening", async ({ page }) => {
  await importControlledProject(page);
  await page.addInitScript(() => {
    const seen = window as unknown as { askedForImport?: boolean };
    new MutationObserver(() => {
      if (/Import project data|Import schedule and cost/.test(document.body?.textContent ?? "")) seen.askedForImport = true;
    }).observe(document, { childList: true, subtree: true });
  });
  for (const [route, heading] of [["/report", "Weekly management report"], ["/schedule-cost", "Performance"]] as const) {
    await page.goto(route);
    await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    await expect(page.getByText(/^Data date /).first()).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { askedForImport?: boolean }).askedForImport)).toBeUndefined();
  }
});

test("asks before an edited report narrative is left unsaved", async ({ page }) => {
  await importControlledProject(page);
  await page.getByRole("link", { name: "Weekly report", exact: true }).click();
  await page.getByLabel("Report author").fill("Controls lead");
  page.once("dialog", (dialog) => void dialog.dismiss());
  await page.getByRole("link", { name: "Key dates", exact: true }).click();
  await expect(page.getByLabel("Report author")).toHaveValue("Controls lead");
  await page.getByRole("button", { name: "Save current draft" }).click();
  await expect(page.getByText(/Draft saved/)).toBeVisible();
  await page.getByRole("link", { name: "Key dates", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Key dates", level: 1 })).toBeVisible();
});

test("downloads the key dates on screen for a spreadsheet", async ({ page }) => {
  await importControlledProject(page);
  await page.getByRole("link", { name: "Key dates", exact: true }).click();
  await page.getByRole("button", { name: /Add 1 imported/ }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download as CSV" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("key-dates.csv");
  const lines = readFileSync(await download.path(), "utf8").trim().split("\r\n");
  expect(lines).toHaveLength(2);
  expect(lines[0]).toContain("Milestone ID,Name,Work package");
  expect(lines[1]).toContain("A-001,Commissioning gate");
});

test("accepts the same file again after it was corrected, then leads on to the result", async ({ page }) => {
  await page.goto("/import");
  const schedule = page.getByLabel("Schedule CSV");
  const choose = async (text: string) => {
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), schedule.click()]);
    await chooser.setFiles({ name: "plan.csv", mimeType: "text/csv", buffer: Buffer.from(text) });
  };
  await choose("first");
  await expect(page.getByText("5 B", { exact: true })).toBeVisible();
  await choose("longer now");
  await expect(page.getByText("10 B", { exact: true })).toBeVisible();

  await importControlledProject(page);
  await page.getByRole("link", { name: "Open the weekly position" }).click();
  await expect(page.getByRole("heading", { name: "Weekly position", level: 1 })).toBeVisible();
});

test("says what is missing before a report can be published", async ({ page }) => {
  await importControlledProject(page);
  await page.getByRole("link", { name: "Weekly report", exact: true }).click();
  const publish = page.getByRole("button", { name: "Publish immutable revision" });
  await expect(publish).toBeDisabled();
  await expect(publish).toHaveAccessibleDescription(/complete the narrative fields; save the current draft; tick the confirmation/);
  await page.getByLabel("Report author").fill("Controls lead");
  await page.getByRole("button", { name: "Save current draft" }).click();
  await expect(publish).not.toHaveAccessibleDescription(/narrative fields|save the current draft/);
});

test("copies the weekly position as text", async ({ page, context, browserName }) => {
  await importControlledProject(page);
  // Only Chromium has these permissions; elsewhere the page can write but the test cannot read back.
  const canRead = browserName === "chromium";
  if (canRead) await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("link", { name: "Weekly position", exact: true }).click();
  await page.getByRole("button", { name: "Copy as text" }).click();
  await expect(page.getByText("Copied", { exact: true })).toBeVisible();
  if (canRead) {
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Delivery confidence: not assessed");
  }
});
