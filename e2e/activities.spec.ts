import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { drawer, uid } from "./helpers";

function isoDate(offsetDays: number) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function setUp(page: Page) {
  const tag = uid();
  const contact = await (
    await page.request.post("/api/contacts", { data: { name: `Kit Example ${tag}`, status: "lead" } })
  ).json();
  const deal = await (
    await page.request.post("/api/deals", {
      data: { name: `Pilot rollout ${tag}`, stage: "new", value: 4000, contact_id: contact.id },
    })
  ).json();
  return { contact, deal };
}

const timeline = (page: Page) => page.getByRole("list", { name: "Timeline" }).getByRole("listitem");

test("log, follow up, mark done, undo, edit and delete activities", async ({ page }) => {
  const { contact, deal } = await setUp(page);

  // A note with an overdue follow-up, from the contact page (the contact is filled in).
  await page.goto(`/contacts/${contact.id}`);
  await page.getByRole("button", { name: "Log activity" }).click();
  await expect(drawer(page).getByLabel("Contact", { exact: true })).toHaveValue(String(contact.id));
  await drawer(page).getByLabel("Description").fill("Chase the signed order form");
  await drawer(page).getByLabel("Follow-up date (optional)").fill(isoDate(-1));
  await drawer(page).getByRole("button", { name: "Log activity" }).click();
  await expect(drawer(page)).toBeHidden();
  await expect(timeline(page).filter({ hasText: "Chase the signed order form" })).toContainText("1 day overdue");

  // A second one due soon.
  await page.getByRole("button", { name: "Log activity" }).click();
  await drawer(page).getByLabel("Description").fill("Send the welcome pack");
  await drawer(page).getByLabel("Follow-up date (optional)").fill(isoDate(3));
  await drawer(page).getByRole("button", { name: "Log activity" }).click();
  await expect(timeline(page).filter({ hasText: "Send the welcome pack" })).toContainText(/^.*Due /s);

  // A call from the deal page (only the deal is filled in); newest first.
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Log activity" }).click();
  await expect(drawer(page).getByLabel("Deal", { exact: true })).toHaveValue(String(deal.id));
  await drawer(page).getByText("Call", { exact: true }).click();
  await drawer(page).getByLabel("Description").fill("Talked through the rollout plan");
  await drawer(page).getByRole("button", { name: "Log activity" }).click();
  await expect(timeline(page).first()).toContainText("Talked through the rollout plan");

  // A stage move adds a "Moved from" entry here and on the dashboard.
  await page.request.post(`/api/deals/${deal.id}/move`, { data: { stage: "qualified", index: 0 } });
  await page.reload();
  await expect(timeline(page).first()).toContainText("Moved from New to Qualified");
  await page.goto("/");
  await expect(page.getByRole("list", { name: "Recent activity" })).toContainText("Moved from New to Qualified");

  // The follow-up is on the dashboard; Mark done removes it, Undo brings it back.
  const followUps = page.getByRole("list", { name: "Open follow-ups" });
  await expect(followUps).toContainText("Chase the signed order form");
  await page.getByRole("checkbox", { name: "Mark done: Chase the signed order form" }).click();
  await expect(followUps).not.toContainText("Chase the signed order form");
  await page.locator("[data-sonner-toast]").getByRole("button", { name: "Undo" }).click();
  await expect(followUps).toContainText("Chase the signed order form");

  // Edit and delete on the contact's timeline.
  await page.goto(`/contacts/${contact.id}`);
  await page.getByRole("button", { name: "Edit activity: Send the welcome pack" }).click();
  await drawer(page).getByLabel("Description").fill("Send the welcome pack and invoice");
  await drawer(page).getByRole("button", { name: "Save changes" }).click();
  await expect(timeline(page).filter({ hasText: "Send the welcome pack and invoice" })).toHaveCount(1);
  await page.getByRole("button", { name: "Delete activity: Send the welcome pack and invoice" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: /^Delete/ })
    .click();
  await expect(timeline(page).filter({ hasText: "Send the welcome pack" })).toHaveCount(0);
});

test("a failed delete or Done tick on a timeline says so", async ({ page, allowErrors }) => {
  allowErrors.push(/status of 500/);
  const { contact } = await setUp(page);
  await page.request.post("/api/activities", {
    data: {
      type: "note",
      contact_id: contact.id,
      description: "Book the site visit",
      occurred_at: `${isoDate(0)}T09:00`,
      follow_up_date: isoDate(2),
    },
  });
  await page.goto(`/contacts/${contact.id}`);
  await page.route("**/api/activities/*", (r) =>
    ["DELETE", "PATCH"].includes(r.request().method())
      ? r.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ detail: `${r.request().method()} failed` }),
        })
      : r.continue(),
  );
  const toasts = page.locator("[data-sonner-toast]");

  await page.getByRole("checkbox", { name: "Done: Book the site visit" }).click();
  await expect(toasts.filter({ hasText: "PATCH failed" })).toBeVisible();

  await page.getByRole("button", { name: "Delete activity: Book the site visit" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: /^Delete/ })
    .click();
  await expect(toasts.filter({ hasText: "DELETE failed" })).toBeVisible();
  await expect(page.getByRole("alertdialog")).toBeVisible(); // still open, so the user can try again
  await page.keyboard.press("Escape"); // the open dialog hides the page from the accessibility tree
  await expect(page.getByRole("alertdialog")).toBeHidden();
  await expect(timeline(page).filter({ hasText: "Book the site visit" })).toHaveCount(1);
});
