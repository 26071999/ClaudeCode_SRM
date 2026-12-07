import { expect, test } from "./fixtures";
import { drawer, uid } from "./helpers";

test("add, search, filter, edit and delete a contact", async ({ page }) => {
  const name = `Robin Testa ${uid()}`;
  await page.goto("/contacts");
  await expect(page.getByRole("columnheader")).toContainText([
    "Name",
    "Status",
    "Organization",
    "Job title",
    "Email",
    "Phone",
  ]);

  await page.getByRole("button", { name: "Add contact" }).click();
  await drawer(page).getByLabel("Name").fill(name);
  await drawer(page).getByLabel("Status").selectOption({ label: "Lead" });
  await drawer(page).getByLabel("Organization").selectOption({ label: "Harbor Health" });
  await drawer(page).getByLabel("Job title").fill("Buyer");
  await drawer(page).getByLabel("Email").fill("robin@example.com");
  await drawer(page).getByRole("button", { name: "Add contact" }).click();
  await expect(drawer(page)).toBeHidden();
  await expect(page.getByRole("row", { name })).toContainText("Harbor Health");

  // Bad email is refused with a message on the field.
  await page.getByRole("button", { name: `Edit ${name}` }).click();
  await drawer(page).getByLabel("Email").fill("not-an-email");
  await drawer(page).getByRole("button", { name: "Save changes" }).click();
  await expect(drawer(page).getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await drawer(page).getByLabel("Email").fill("robin.t@example.com");
  await drawer(page).getByLabel("Status").selectOption({ label: "Customer" });
  await drawer(page).getByRole("button", { name: "Save changes" }).click();
  await expect(drawer(page)).toBeHidden();
  await page.reload();
  await expect(page.getByRole("row", { name })).toContainText("robin.t@example.com");

  // Status filter: each count matches the rows it shows.
  const filter = page.getByRole("radiogroup", { name: "Filter by status" });
  for (const label of ["Leads", "Qualified", "Customers", "All"]) {
    const radio = filter.getByRole("radio", { name: new RegExp(`^${label}`) });
    await radio.click();
    await expect(radio).toHaveAttribute("aria-checked", "true");
    const count = Number((await radio.innerText()).replace(/\D/g, ""));
    await expect(page.locator("tbody tr")).toHaveCount(count);
  }
  await filter.getByRole("radio", { name: /^Leads/ }).click();
  await expect(page.getByRole("row", { name })).toBeHidden();
  await filter.getByRole("radio", { name: /^Customers/ }).click();
  await expect(page.getByRole("row", { name })).toBeVisible();

  // Search and no matches
  await filter.getByRole("radio", { name: /^All/ }).click();
  await page.getByPlaceholder("Search contacts").fill("zzqx");
  await expect(page.getByText('No contacts match "zzqx".')).toBeVisible();
  await page.getByPlaceholder("Search contacts").fill(name);
  await expect(page.locator("tbody tr")).toHaveCount(1);

  // Record page links to the organization
  await page.getByRole("row", { name }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
  await page.getByRole("link", { name: "Harbor Health" }).first().click();
  await expect(page).toHaveURL(/\/organizations\/\d+$/);
  await page.goBack();

  await page.getByRole("button", { name: "Delete" }).first().click();
  await expect(page.getByRole("alertdialog")).toContainText("Nothing else is linked to this contact.");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete contact" }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(page.getByRole("row", { name })).toBeHidden();
});
