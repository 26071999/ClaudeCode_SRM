import { execFileSync } from "node:child_process";
import path from "node:path";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { drawer, topBar } from "./helpers";
import { DB_PATH } from "./playwright.config";

// Light and dark mode (R8.5): the top-bar toggle, the saved choice and every section following it.

const LIGHT_PAGE = "rgb(240, 244, 245)";
const DARK_PAGE = "rgb(4, 35, 46)";
const BLACK = "rgb(0, 0, 0)";
const WHITE = "rgb(255, 255, 255)";

const html = (page: Page) => page.locator("html");
const toggle = (page: Page) => topBar(page).getByRole("button", { name: /^Switch to (dark|light) mode$/ });
const rail = (page: Page) => page.getByRole("navigation", { name: "Main" });
// The first panel on the page (the dashboard's Midnight summary band is not a panel).
const aPanel = (page: Page) => page.locator('main section:not([aria-label="Summary"])').first();

const background = (locator: Locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor);

async function expectMode(page: Page, mode: "light" | "dark") {
  const dark = mode === "dark";
  if (dark) await expect(html(page)).toHaveAttribute("data-theme", "dark");
  else await expect(html(page)).not.toHaveAttribute("data-theme");
  await expect.poll(() => background(page.locator("body"))).toBe(dark ? DARK_PAGE : LIGHT_PAGE);
  await expect(toggle(page)).toHaveAccessibleName(dark ? "Switch to light mode" : "Switch to dark mode");
}

async function expectDarkPanels(page: Page) {
  await expect.poll(() => background(page.locator("body"))).toBe(DARK_PAGE);
  await expect(aPanel(page)).toBeVisible();
  expect(await background(aPanel(page))).toBe(BLACK);
}

async function saveMode(page: Page, value: string) {
  await page.evaluate((v) => localStorage.setItem("accountable-theme", v), value);
}

test("the app opens in light mode", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("tile-open")).toBeVisible();
  await expectMode(page, "light");
  expect(await background(aPanel(page))).toBe(WHITE);
});

test("the toggle switches to dark mode, and the choice survives a reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("tile-open")).toBeVisible();

  await toggle(page).click();
  await expectMode(page, "dark");
  await expectDarkPanels(page);

  await page.reload();
  await expect(page.getByTestId("tile-open")).toBeVisible();
  await expectMode(page, "dark");

  await toggle(page).click();
  await expectMode(page, "light");
  await page.reload();
  await expect(page.getByTestId("tile-open")).toBeVisible();
  await expectMode(page, "light");
});

test("a reload in dark mode is dark before the app's code runs", async ({ page }) => {
  await page.goto("/");
  await saveMode(page, "dark");

  // Hold back the app's entry script, so only index.html (and its inline script) has run.
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/src/main.tsx", async (route) => {
    await held;
    await route.continue();
  });
  await page.reload({ waitUntil: "commit" });

  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("#root")).toBeEmpty();

  // In the dev server the CSS arrives with the app's script, so the colours are checked once it is let through.
  release();
  await expect(page.getByTestId("tile-open")).toBeVisible();
  await expectMode(page, "dark");
});

test("every section, record page, drawer and dialog follows dark mode", async ({ page }) => {
  await page.goto("/");
  await toggle(page).click();
  await expectMode(page, "dark");

  for (const [link, ready] of [
    ["Pipeline", page.getByTestId("deal-card").first()],
    ["Contacts", page.getByRole("row", { name: "Omar Haddad" })],
    ["Organizations", page.getByRole("row", { name: "Harbor Health" })],
    ["Deals", page.getByRole("row", { name: "Treasury reports" })],
    ["Dashboard", page.getByTestId("tile-open")],
  ] as const) {
    await rail(page).getByRole("link", { name: link }).click();
    await expect(ready).toBeVisible();
    await expectDarkPanels(page);
  }

  await rail(page).getByRole("link", { name: "Deals" }).click();
  await page.getByRole("row", { name: "Treasury reports" }).getByRole("cell").first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Treasury reports" })).toBeVisible();
  await expectDarkPanels(page);

  await topBar(page).getByRole("button", { name: "Add deal" }).click();
  await expect(drawer(page).getByLabel("Deal name")).toBeVisible();
  expect(await background(drawer(page))).toBe(BLACK);
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();

  await rail(page).getByRole("link", { name: "Deals" }).click();
  await page.getByRole("button", { name: "Delete Treasury reports" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  expect(await background(dialog)).toBe(BLACK);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
});

test("dark mode stays on through navigation and a data reset", async ({ page }) => {
  await page.goto("/");
  await toggle(page).click();
  await rail(page).getByRole("link", { name: "Pipeline" }).click();
  await rail(page).getByRole("link", { name: "Contacts" }).click();
  await expectMode(page, "dark");

  execFileSync("uv", ["run", "python", "-m", "accountable.seed", "--reset"], {
    cwd: path.resolve(__dirname, ".."),
    env: { ...process.env, ACCOUNTABLE_DB_PATH: DB_PATH },
  });
  await page.reload();
  await expect(page.getByRole("row", { name: "Omar Haddad" })).toBeVisible();
  await expectMode(page, "dark");
});

test("an unknown saved value opens in light mode", async ({ page }) => {
  await page.goto("/");
  await saveMode(page, "blue");
  await page.reload();
  await expect(page.getByTestId("tile-open")).toBeVisible();
  await expectMode(page, "light");
});
