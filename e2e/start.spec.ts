import { expect, test } from "./fixtures";
import { WEB_PORT } from "./playwright.config";

test("both 127.0.0.1 and localhost land on the dashboard with sample data", async ({ page }) => {
  for (const host of ["127.0.0.1", "localhost"]) {
    await page.goto(`http://${host}:${WEB_PORT}/`);
    await expect(page.getByRole("heading", { level: 1, name: /^Good (morning|afternoon|evening)$/ })).toBeVisible();
    await expect(page.getByTestId("tile-open")).toHaveText(/^\$[1-9]/);
    await expect(page.getByTestId("follow-up").first()).toBeVisible();
  }
});

test("every page shows data", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(page.getByTestId("deal-card")).not.toHaveCount(0);
  for (const [path, row] of [
    ["/deals", "Treasury reports"],
    ["/contacts", "Omar Haddad"],
    ["/organizations", "Harbor Health"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("row", { name: row })).toBeVisible();
    expect(await page.locator("tbody tr").count()).toBeGreaterThan(5);
  }
});
