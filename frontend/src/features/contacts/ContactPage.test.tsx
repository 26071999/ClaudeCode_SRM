import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { calls, fakeApi } from "../../test/fakeApi";
import { renderApp } from "../../test/render";
import { aContact, aDeal, aTimelineItem, anOrganization } from "../../test/samples";
// Load the whole app while collecting tests, so the first test is not slowed by the import.
import "../../app/routes";

const dana = aContact();
const detail = {
  ...dana,
  organization: { id: 1, name: "Harbor Health" },
  deals: [aDeal({ close_date: null })],
  timeline: [aTimelineItem()],
};

test("shows the contact's facts, deals and timeline", async () => {
  fakeApi({ "GET /api/contacts/:id": detail });
  await renderApp("/contacts/1");

  expect(await screen.findByRole("heading", { name: /Dana Lee/ })).toBeInTheDocument();
  expect(screen.getByText("Customer")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Harbor Health" })).toHaveAttribute("href", "/organizations/1");
  expect(screen.getByRole("link", { name: "dana.lee@harbor.example" })).toHaveAttribute(
    "href",
    "mailto:dana.lee@harbor.example",
  );
  expect(screen.getByText("+1 555 0100")).toBeInTheDocument();
  expect(screen.getByText("Deals (1)")).toBeInTheDocument();
  expect(screen.getAllByRole("link", { name: "Harbor Health rollout" })[0]).toHaveAttribute("href", "/deals/1");
  expect(screen.getByRole("list", { name: "Timeline" })).toHaveTextContent("Talked through the proposal");
  expect(document.title).toBe("Dana Lee · Accountable");
});

test("a contact with nothing linked shows dashes and empty lists", async () => {
  fakeApi({
    "GET /api/contacts/:id": {
      ...detail,
      organization: null,
      job_title: null,
      email: null,
      phone: null,
      deals: [],
      timeline: [],
    },
  });
  await renderApp("/contacts/1");
  expect(await screen.findByText("Dana Lee isn't the main contact on any deal.")).toBeInTheDocument();
  expect(screen.getByText(/Nothing logged yet/)).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Harbor Health" })).not.toBeInTheDocument();
});

test("a contact that doesn't exist says so", async () => {
  fakeApi({ "GET /api/contacts/:id": { status: 404, body: { detail: "Contact not found" } } });
  await renderApp("/contacts/99");
  expect(await screen.findByText("This contact doesn't exist.")).toBeInTheDocument();
});

test("a load failure shows the error", async () => {
  fakeApi({ "GET /api/contacts/:id": { status: 500, body: { detail: "Database is down" } } });
  await renderApp("/contacts/1");
  expect(await screen.findByText("Database is down")).toBeInTheDocument();
});

test("Log activity starts with this contact and says when a follow-up was set", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/contacts/:id": detail,
    "GET /api/contacts": [dana],
    "GET /api/deals": [aDeal()],
    "POST /api/activities": { body: {} },
  });
  await renderApp("/contacts/1");
  await user.click(await screen.findByRole("button", { name: "Log activity" }));
  const drawer = await screen.findByRole("dialog", { name: "Log activity" });
  expect(await within(drawer).findByRole("option", { name: "Dana Lee" })).toBeInTheDocument();
  expect(within(drawer).getByLabelText("Contact")).toHaveValue("1");
  expect(within(drawer).getByLabelText("Description")).toHaveFocus();

  await user.click(within(drawer).getByLabelText("Email"));
  await user.type(within(drawer).getByLabelText("Description"), "Sent the contract");
  await user.type(within(drawer).getByLabelText("Follow-up date (optional)"), "2026-12-20");
  await user.click(within(drawer).getByRole("button", { name: "Log activity" }));

  expect(await screen.findByText("Activity logged with a follow-up")).toBeInTheDocument();
  expect(calls.find((c) => c.method === "POST")?.body).toMatchObject({
    type: "email",
    description: "Sent the contract",
    follow_up_date: "2026-12-20",
    contact_id: 1,
    deal_id: null,
  });
});

test("an activity without a follow-up is just logged", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/contacts/:id": detail,
    "GET /api/contacts": [dana],
    "GET /api/deals": [],
    "POST /api/activities": { body: {} },
  });
  await renderApp("/contacts/1");
  await user.click(await screen.findByRole("button", { name: "Log activity" }));
  const drawer = await screen.findByRole("dialog", { name: "Log activity" });
  await user.type(within(drawer).getByLabelText("Description"), "Quick note");
  await user.click(within(drawer).getByRole("button", { name: "Log activity" }));
  expect(await screen.findByText("Activity logged")).toBeInTheDocument();
});

test("a server field error on an activity shows on that field", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/contacts/:id": detail,
    "GET /api/contacts": [dana],
    "GET /api/deals": [],
    "POST /api/activities": {
      status: 422,
      body: { detail: [{ loc: ["body", "occurred_at"], msg: "Can't be in the future" }] },
    },
  });
  await renderApp("/contacts/1");
  await user.click(await screen.findByRole("button", { name: "Log activity" }));
  const drawer = await screen.findByRole("dialog", { name: "Log activity" });
  await user.type(within(drawer).getByLabelText("Description"), "Quick note");
  await user.click(within(drawer).getByRole("button", { name: "Log activity" }));
  expect(await within(drawer).findByText("Can't be in the future")).toBeInTheDocument();
});

test("Edit saves the contact", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/contacts/:id": detail,
    "GET /api/organizations": [anOrganization()],
    "PUT /api/contacts/:id": dana,
  });
  await renderApp("/contacts/1");
  await user.click(await screen.findByRole("button", { name: "Edit" }));
  const drawer = await screen.findByRole("dialog", { name: "Edit contact" });
  expect(within(drawer).getByLabelText("Name")).toHaveFocus();
  await user.clear(within(drawer).getByLabelText("Phone"));
  await user.click(within(drawer).getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Changes saved")).toBeInTheDocument();
  expect(calls.find((c) => c.method === "PUT")?.body).toMatchObject({ name: "Dana Lee", phone: null });
});

test("Delete removes the contact and goes back to the list", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/contacts/:id": detail,
    "GET /api/contacts/:id/delete-impact": { deals_kept: 0, activities_deleted: 1, activities_kept: 0 },
    "DELETE /api/contacts/:id": { status: 204 },
    "GET /api/contacts": [],
  });
  const { router } = await renderApp("/contacts/1");
  await user.click(await screen.findByRole("button", { name: "Delete" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(await within(dialog).findByText("1 activity linked only to this contact will be deleted.")).toBeVisible();
  await user.click(within(dialog).getByRole("button", { name: "Delete contact" }));
  expect(await screen.findByText("Dana Lee deleted")).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/contacts");
});
