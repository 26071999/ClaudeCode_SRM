import { expect, test } from "./fixtures";
import { drawer, uid } from "./helpers";

test("add, search, sort, edit and delete an organization", async ({ page }) => {
  const name = `Testbed Labs ${uid()}`;
  await page.goto("/organizations");
  await expect(page.getByRole("columnheader")).toContainText([
    "Name",
    "Industry",
    "Website",
    "Contacts",
    "Open deals",
    "Open value",
  ]);

  // Add
  await page.getByRole("button", { name: "Add organization" }).click();
  await drawer(page).getByLabel("Name").fill(name);
  await drawer(page).getByLabel("Industry").fill("Robotics");
  await drawer(page).getByLabel("Website").fill("testbed.example");
  await drawer(page).getByRole("button", { name: "Add organization" }).click();
  await expect(drawer(page)).toBeHidden();
  await expect(page.getByRole("row", { name })).toContainText("Robotics");

  // Search, and the "no matches" state
  const search = page.getByPlaceholder("Search organizations");
  await search.fill(name);
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await search.fill("zzqx");
  await expect(page.getByText('No organizations match "zzqx".')).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).first().click();
  await expect(page.getByRole("row", { name: "Harbor Health" })).toBeVisible();

  // Sort by name, both ways
  const header = page.getByRole("columnheader", { name: "Name" });
  const names = async () => (await page.locator("tbody tr td:first-child").allInnerTexts()).map((t) => t.trim());
  await header.getByRole("button").click();
  const first = await header.getAttribute("aria-sort");
  const a = await names();
  await header.getByRole("button").click();
  const second = await header.getAttribute("aria-sort");
  const b = await names();
  expect(new Set([first, second])).toEqual(new Set(["ascending", "descending"]));
  const asc = first === "ascending" ? a : b;
  expect(asc).toEqual([...asc].sort((x, y) => x.localeCompare(y)));

  // Edit, and the change survives a reload
  await page.getByRole("button", { name: `Edit ${name}` }).click();
  await drawer(page).getByLabel("Industry").fill("Aerospace");
  await drawer(page).getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("row", { name })).toContainText("Aerospace");
  await page.reload();
  await expect(page.getByRole("row", { name })).toContainText("Aerospace");

  // The delete confirm shows what stays
  await page.getByRole("button", { name: "Delete Harbor Health" }).click();
  await expect(page.getByRole("alertdialog")).toContainText(
    /Its \d+ contacts? and \d+ deals? will stay, with no organization\./,
  );
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();

  await page.getByRole("button", { name: `Delete ${name}` }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Nothing else is linked to it.");
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: /^Delete/ })
    .click();
  await expect(page.getByRole("row", { name })).toBeHidden();
  await page.reload();
  await expect(page.getByRole("row", { name: "Harbor Health" })).toBeVisible();
  await expect(page.getByRole("row", { name })).toBeHidden();
});

test("a row opens the record page with its contacts and deals", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("row", { name: "Harbor Health" }).click();
  await expect(page).toHaveURL(/\/organizations\/\d+$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Harbor Health");
  await expect(page.getByRole("link", { name: "Omar Haddad" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Clinic scheduling suite" }).first()).toBeVisible();
});
