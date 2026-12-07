import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { calls, fakeApi } from "../../test/fakeApi";
import { renderApp } from "../../test/render";
import { aContact, aDeal, anOrganization } from "../../test/samples";
// Load the whole app while collecting tests, so the first test is not slowed by the import.
import "../../app/routes";

const harbor = anOrganization({ notes: "Met at the spring expo" });
const dana = aContact();
const omar = aContact({ id: 2, name: "Omar Haddad", job_title: null, status: "lead" });
const rollout = aDeal({ close_date: "2020-01-15", is_late: true });
const detail = { ...harbor, contacts: [dana, omar], deals: [rollout] };

test("shows the organization's facts, notes, contacts and deals", async () => {
  fakeApi({ "GET /api/organizations/:id": detail });
  await renderApp("/organizations/1");

  expect(await screen.findByRole("heading", { name: "Harbor Health" })).toBeInTheDocument();
  expect(screen.getByText("Healthcare")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "harbor.example" })).toHaveAttribute("href", "https://harbor.example");
  expect(screen.getByText("Met at the spring expo")).toBeInTheDocument();
  expect(screen.getByText("Contacts (2)")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Dana Lee" })).toHaveAttribute("href", "/contacts/1");
  expect(screen.getByText("Operations Director")).toBeInTheDocument();
  expect(screen.getByText("No job title")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Harbor Health rollout" })).toHaveAttribute("href", "/deals/1");
});

test("a website with its own scheme is linked as given; missing facts show a dash", async () => {
  fakeApi({
    "GET /api/organizations/:id": {
      ...detail,
      website: "http://birch.example",
      industry: null,
      notes: null,
      contacts: [],
      deals: [],
    },
  });
  await renderApp("/organizations/1");
  expect(await screen.findByRole("link", { name: "http://birch.example" })).toHaveAttribute(
    "href",
    "http://birch.example",
  );
  expect(screen.getByText("No contacts at this organization yet.")).toBeInTheDocument();
  expect(screen.getByText("No deals with this organization yet.")).toBeInTheDocument();
  expect(screen.queryByText("Notes")).not.toBeInTheDocument();
});

test("no website shows a dash instead of a link", async () => {
  fakeApi({ "GET /api/organizations/:id": { ...detail, website: null } });
  await renderApp("/organizations/1");
  await screen.findByRole("heading", { name: "Harbor Health" });
  expect(screen.queryByRole("link", { name: /example/ })).not.toBeInTheDocument();
});

test("an organization that doesn't exist says so", async () => {
  fakeApi({ "GET /api/organizations/:id": { status: 404, body: { detail: "Organization not found" } } });
  await renderApp("/organizations/99");
  expect(await screen.findByText("This organization doesn't exist.")).toBeInTheDocument();
});

test("a load failure shows the error", async () => {
  fakeApi({ "GET /api/organizations/:id": { status: 500, body: { detail: "Database is down" } } });
  await renderApp("/organizations/1");
  expect(await screen.findByText("Database is down")).toBeInTheDocument();
});

test("Edit saves the organization", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations/:id": detail, "PUT /api/organizations/:id": harbor });
  await renderApp("/organizations/1");
  await user.click(await screen.findByRole("button", { name: "Edit" }));
  const drawer = await screen.findByRole("dialog", { name: "Edit organization" });
  await user.clear(within(drawer).getByLabelText("Notes"));
  await user.click(within(drawer).getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Changes saved")).toBeInTheDocument();
  expect(calls.find((c) => c.method === "PUT")?.body).toMatchObject({ name: "Harbor Health", notes: null });
});

test("Add contact opens a contact drawer with this organization chosen", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations/:id": detail, "GET /api/organizations": [harbor] });
  await renderApp("/organizations/1");
  await user.click(await screen.findByRole("button", { name: "Add contact" }));
  const drawer = await screen.findByRole("dialog", { name: "Add contact" });
  expect(await within(drawer).findByRole("option", { name: "Harbor Health" })).toBeInTheDocument();
  expect(within(drawer).getByLabelText("Organization")).toHaveValue("1");
});

test("Add deal opens the deal drawer", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations/:id": detail });
  await renderApp("/organizations/1");
  await screen.findByRole("heading", { name: "Harbor Health" });
  // The top bar has its own "Add deal"; the organization's one comes last on the page.
  await user.click(screen.getAllByRole("button", { name: "Add deal" }).at(-1)!);
  expect(await screen.findByRole("dialog", { name: "Add deal" })).toBeInTheDocument();
});

test("Delete removes the organization and goes back to the list", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/organizations/:id": detail,
    "GET /api/organizations/:id/delete-impact": { contacts_kept: 1, deals_kept: 0 },
    "DELETE /api/organizations/:id": { status: 204 },
    "GET /api/organizations": [],
  });
  const { router } = await renderApp("/organizations/1");
  await user.click(await screen.findByRole("button", { name: "Delete" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(await within(dialog).findByText("Its 1 contact will stay, with no organization.")).toBeVisible();
  await user.click(within(dialog).getByRole("button", { name: "Delete organization" }));
  expect(await screen.findByText("Harbor Health deleted")).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/organizations");
});
