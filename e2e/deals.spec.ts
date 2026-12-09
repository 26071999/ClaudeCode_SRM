import { expect, test } from "./fixtures";
import { drawer, topBar, uid } from "./helpers";

test("add, edit the stage, search, sort and delete a deal", async ({ page }) => {
  const name = `Rooftop sensors ${uid()}`;
  await page.goto("/deals");
  await expect(page.getByRole("columnheader")).toContainText([
    "Name",
    "Stage",
    "Value",
    "Probability",
    "Expected",
    "Organization",
    "Main contact",
    "Close date",
  ]);

  // The Deals page has no Add deal of its own; the top bar's button adds deals (concern 21).
  await expect(page.locator("main > :not(header)").getByRole("button", { name: "Add deal" })).toHaveCount(0);
  await topBar(page).getByRole("button", { name: "Add deal" }).click();
  await drawer(page).getByLabel("Deal name").fill(name);
  await expect(drawer(page).getByLabel("Probability (%)")).toHaveValue("20");
  await drawer(page).getByLabel("Value (USD)").fill("12500");
  await drawer(page).getByLabel("Organization").selectOption({ label: "Harbor Health" });
  await drawer(page).getByRole("button", { name: "Add deal" }).click();
  await expect(drawer(page)).toBeHidden();
  const row = page.getByRole("row", { name });
  await expect(row).toContainText("New");
  await expect(row).toContainText("$12,500");
  await expect(row).toContainText("20%");

  // Changing the stage changes the probability shown in the table.
  await page.getByRole("button", { name: `Edit ${name}` }).click();
  await drawer(page).getByLabel("Stage", { exact: true }).selectOption({ label: "Proposal" });
  await expect(drawer(page).getByLabel("Probability (%)")).toHaveValue("60");
  await drawer(page).getByRole("button", { name: "Save changes" }).click();
  await expect(drawer(page)).toBeHidden();
  await expect(row).toContainText("Proposal");
  await expect(row).toContainText("60%");
  await expect(row).toContainText("$7,500");
  await page.reload();
  await expect(page.getByRole("row", { name })).toContainText("60%");

  // Late deals carry a pill.
  await expect(page.getByRole("row", { name: "Dock scheduling" })).toContainText("Late");

  // Search, no matches, sort by value
  await page.getByPlaceholder("Search deals").fill("zzqx");
  await expect(page.getByText('No deals match "zzqx".')).toBeVisible();
  await page.getByPlaceholder("Search deals").fill("");
  const header = page.getByRole("columnheader", { name: "Value" });
  await header.getByRole("button").click();
  const dir = await header.getAttribute("aria-sort");
  const values = (await page.locator("tbody tr td:nth-child(3)").allInnerTexts()).map((t) =>
    Number(t.replace(/[^0-9.]/g, "")),
  );
  const sorted = [...values].sort((a, b) => (dir === "ascending" ? a - b : b - a));
  expect(values).toEqual(sorted);

  // The row opens the record page (click the name: other cells hold links of their own); delete from there.
  await page.getByRole("row", { name }).getByRole("cell").first().click();
  await expect(page).toHaveURL(/\/deals\/\d+$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
  await page.getByRole("button", { name: "Delete" }).first().click();
  await expect(page.getByRole("alertdialog")).toContainText(/stage change/);
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete deal" }).click();
  await expect(page).toHaveURL(/\/deals$/);
  await expect(page.getByRole("row", { name })).toBeHidden();
});
