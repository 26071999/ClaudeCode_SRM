import { expect, test } from "./fixtures";
import { drawer, topBar } from "./helpers";

const ITEMS = [
  { label: "Dashboard", path: "/", crumb: "Dashboard" },
  { label: "Pipeline", path: "/pipeline", crumb: "Pipeline" },
  { label: "Deals", path: "/deals", crumb: "Deals" },
  { label: "Contacts", path: "/contacts", crumb: "Contacts" },
  { label: "Organizations", path: "/organizations", crumb: "Organizations" },
];

test("each rail item opens its page and is marked", async ({ page }) => {
  await page.goto("/");
  const rail = page.getByRole("navigation", { name: "Main" });
  for (const item of ITEMS) {
    await rail.getByRole("link", { name: item.label }).click();
    await expect(page).toHaveURL(new RegExp(`${item.path === "/" ? "/$" : item.path + "$"}`));
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText(item.crumb);
    await expect(rail.getByRole("link", { name: item.label })).toHaveAttribute("aria-current", "page");
    for (const other of ITEMS.filter((o) => o !== item)) {
      await expect(rail.getByRole("link", { name: other.label })).not.toHaveAttribute("aria-current", "page");
    }
  }
});

test("Add deal in the top bar opens the drawer from every page", async ({ page }) => {
  for (const item of ITEMS) {
    await page.goto(item.path);
    await topBar(page).getByRole("button", { name: "Add deal" }).click();
    await expect(drawer(page).getByRole("heading", { name: "Add deal" })).toBeVisible();
    await drawer(page).getByRole("button", { name: "Cancel" }).click();
    await expect(drawer(page)).toBeHidden();
  }
});
