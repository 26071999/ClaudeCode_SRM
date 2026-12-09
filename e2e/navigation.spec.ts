import { expect, test } from "./fixtures";
import { drawer, sidebar, topBar } from "./helpers";
import type { Page } from "@playwright/test";

const ITEMS = [
  { label: "Dashboard", path: "/" },
  { label: "Pipeline", path: "/pipeline" },
  { label: "Deals", path: "/deals" },
  { label: "Contacts", path: "/contacts" },
  { label: "Organizations", path: "/organizations" },
];

const toggle = (page: Page) => sidebar(page).getByRole("button", { name: /sidebar/ });

async function collapse(page: Page) {
  await toggle(page).click();
  await expect(sidebar(page)).toHaveAttribute("data-state", "collapsed");
}

async function eachLinkOpensItsPage(page: Page) {
  for (const item of ITEMS) {
    await sidebar(page).getByRole("link", { name: item.label }).click();
    await expect(page).toHaveURL(new RegExp(`${item.path === "/" ? "/$" : item.path + "$"}`));
    await expect(sidebar(page).getByRole("link", { name: item.label })).toHaveAttribute("aria-current", "page");
    for (const other of ITEMS.filter((o) => o !== item)) {
      await expect(sidebar(page).getByRole("link", { name: other.label })).not.toHaveAttribute("aria-current", "page");
    }
  }
}

/** Waits for the slide to finish at the given width, then checks the main area starts where the sidebar ends. */
async function expectWidth(page: Page, width: number) {
  await expect.poll(async () => Math.round((await sidebar(page).boundingBox())?.width ?? 0)).toBe(width);
  const nav = (await sidebar(page).boundingBox())!;
  const main = (await page.locator("main").boundingBox())!;
  expect(Math.round(main.x)).toBe(Math.round(nav.x + nav.width));
}

test("each sidebar link opens its page and is marked, expanded", async ({ page }) => {
  await page.goto("/");
  await expect(sidebar(page)).toHaveAttribute("data-state", "expanded");
  await eachLinkOpensItsPage(page);
});

test("each sidebar link opens its page and is marked, collapsed", async ({ page }) => {
  await page.goto("/");
  await collapse(page);
  await eachLinkOpensItsPage(page);
});

test("the sidebar remembers being collapsed or expanded after a reload", async ({ page }) => {
  await page.goto("/deals");
  await collapse(page);
  await page.reload();
  await expect(sidebar(page)).toHaveAttribute("data-state", "collapsed");
  await expect(toggle(page)).toHaveAccessibleName("Expand sidebar");

  await toggle(page).click();
  await page.reload();
  await expect(sidebar(page)).toHaveAttribute("data-state", "expanded");
});

test("tooltips show the link names only when collapsed", async ({ page }) => {
  await page.goto("/");
  await sidebar(page).getByRole("link", { name: "Pipeline" }).hover();
  await page.waitForTimeout(500);
  await expect(page.getByRole("tooltip")).toHaveCount(0);

  await collapse(page);
  await sidebar(page).getByRole("link", { name: "Contacts" }).hover();
  await expect(page.getByRole("tooltip", { name: "Contacts" })).toBeVisible();
});

test("the main area starts where the sidebar ends, expanded and collapsed", async ({ page }) => {
  await page.goto("/");
  await expectWidth(page, 220);

  await collapse(page);
  await expectWidth(page, 72);
});

test("no page shows a breadcrumb", async ({ page }) => {
  for (const path of ["/", "/pipeline", "/deals", "/contacts", "/organizations", "/deals/1", "/no-such-page"]) {
    await page.goto(path);
    await expect(sidebar(page)).toBeVisible();
    await expect(page.getByRole("navigation", { name: /breadcrumb/i })).toHaveCount(0);
    await expect(page.getByText(/Accountable \//)).toHaveCount(0);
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
