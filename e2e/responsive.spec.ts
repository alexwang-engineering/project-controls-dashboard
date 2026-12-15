import {
  expectNoAutomatedWcagViolations,
  openPrimaryRoute,
  primaryRoutes,
} from "./helpers/accessibility";
import {
  importFullAsterProject,
  seedFullAsterManagementRegisters,
} from "./helpers/fullAsterReport";
import { expect, test } from "./support/test";

test("keeps every input-first route within a 390 pixel viewport", async ({
  page,
}) => {
  const routes = [
    "/",
    "/import",
    "/schedule-cost",
    "/milestones",
    "/risks",
    "/changes",
    "/report",
    "/settings",
  ];

  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator("main")).toBeVisible();
    const widths = await page.evaluate(() => ({
      body: document.body.scrollWidth,
      document: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
    }));
    expect(widths.body, `${route} body width`).toBeLessThanOrEqual(
      widths.viewport,
    );
    expect(widths.document, `${route} document width`).toBeLessThanOrEqual(
      widths.viewport,
    );

    const undersizedTargets = await page
      .locator(
        ".button, button:not([disabled]), select, textarea, summary, input:not([type='checkbox']):not([type='radio']):not([type='hidden'])",
      )
      .evaluateAll((elements) =>
        elements
          .filter((element) => {
            const style = getComputedStyle(element);
            const bounds = element.getBoundingClientRect();
            return (
              style.visibility !== "hidden" &&
              style.display !== "none" &&
              bounds.width > 0 &&
              bounds.height > 0 &&
              (bounds.width < 24 || bounds.height < 24)
            );
          })
          .map((element) => {
            const bounds = element.getBoundingClientRect();
            return {
              name:
                element.getAttribute("aria-label") ??
                element.textContent?.trim().slice(0, 80) ??
                element.tagName,
              width: Math.round(bounds.width),
              height: Math.round(bounds.height),
            };
          }),
      );
    expect(undersizedTargets, `${route} target size`).toEqual([]);
  }
});

test("keeps the controlled milestone editor reachable on mobile", async ({ page }) => {
  await page.goto("/milestones");
  await page.getByRole("button", { name: "Add milestone" }).click();

  await expect(
    page.getByRole("heading", { name: "Add milestone", level: 2 }),
  ).toBeVisible();
  await expect(page.getByLabel("Milestone ID")).toBeVisible();
  await expect(page.getByLabel("Management decision required")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save milestone" })).toBeVisible();

  const widths = await page.evaluate(() => ({
    body: document.body.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(widths.body).toBeLessThanOrEqual(widths.viewport);
});

test("keeps a loaded project readable on phones from 390 down to 320 pixels", async ({
  page,
}) => {
  test.setTimeout(150_000);
  await importFullAsterProject(page);
  await seedFullAsterManagementRegisters(page);

  // One open early warning, so the register table is on the Risks page.
  await page.goto("/risks");
  await page.getByRole("button", { name: "Add an early warning" }).click();
  const form = page.getByRole("form", { name: "New early warning" });
  await form.getByLabel("The matter").fill("Panel deliveries for the north substation are late.");
  await form.getByLabel(/delay Completion/i).first().check();
  await form.getByLabel("Given by").selectOption("contractor");
  await form.getByLabel("Date given").fill("2026-06-10");
  await form.getByLabel("Agreed action").fill("Resequence testing around the late panels.");
  await form.getByLabel("Action owner").fill("Package manager");
  await form.getByLabel("Action due").fill("2026-06-20");
  await form.getByRole("button", { name: "Add to the draft register" }).click();
  await expect(page.getByRole("table").filter({ hasText: "Panel deliveries" })).toBeVisible();

  // The weekly position stacks: the report first at full width, then the evidence.
  await page.goto("/");
  const report = await page.locator(".position__report").boundingBox();
  const evidence = await page.locator(".position__evidence").boundingBox();
  expect(report?.width, "weekly report width").toBeGreaterThanOrEqual(380);
  expect(evidence?.y, "evidence below the report").toBeGreaterThanOrEqual(
    (report?.y ?? 0) + (report?.height ?? 0) - 1,
  );

  for (const width of [390, 360, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of primaryRoutes) {
      await openPrimaryRoute(page, route);
      const widths = await page.evaluate(() => ({
        document: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
      }));
      expect(widths.document, `${route[0]} at ${width} px`).toBeLessThanOrEqual(
        widths.viewport,
      );
      if (width === 390) {
        await expectNoAutomatedWcagViolations(page, `${route[0]} loaded at 390 px`);
      }
    }
  }
});
