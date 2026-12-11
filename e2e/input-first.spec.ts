import { expect, test } from "./support/test";

test("opens without demonstration data and directs the user to controlled input", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Weekly position", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("No project loaded", { exact: true })).toBeVisible();
  await expect(page.getByText("No project imported yet", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Import project data to continue", level: 2 }),
  ).toBeVisible();
  await expect(
    page.getByRole("table", { name: "Headline performance indicators" }),
  ).toHaveCount(0);
});

test("provides a three-step guide on every primary page", async ({ page }) => {
  const routes = [
    ["/import", "Import and data quality"],
    ["/milestones", "Key dates"],
    ["/risks", "Risks and early warnings"],
    ["/changes", "Change control"],
    ["/report", "Weekly management report"],
    ["/settings", "Settings and data"],
  ] as const;

  for (const [route, title] of routes) {
    await page.goto(route);
    await expect(
      page.getByRole("heading", { name: title, level: 1 }),
    ).toBeVisible();
    await page.getByRole("region", { name: `How to use ${title}` }).locator("summary").click();
    await expect(
      page
        .getByRole("region", { name: `How to use ${title}` })
        .getByRole("listitem"),
    ).toHaveCount(3);
  }
});
