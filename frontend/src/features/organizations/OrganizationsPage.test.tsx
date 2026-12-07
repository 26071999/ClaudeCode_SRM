import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toaster } from "sonner";
import { calls, fakeApi } from "../../test/fakeApi";
import { renderPage } from "../../test/render";
import { anOrganization } from "../../test/samples";
import { OrganizationsPage } from "./OrganizationsPage";

const harbor = anOrganization();
const birch = anOrganization({ id: 2, name: "Birch Logistics", industry: null, website: null, open_value: 0 });

function renderList() {
  return renderPage(
    <>
      <OrganizationsPage />
      <Toaster />
    </>,
    { url: "/organizations", path: "/organizations" },
  );
}

const sent = (method: string, path: string) => calls.find((c) => c.method === method && c.path === path)?.body;

test("lists the organizations from the server", async () => {
  fakeApi({ "GET /api/organizations": [harbor, birch] });
  renderList();
  expect(await screen.findByText("Harbor Health")).toBeInTheDocument();
  expect(screen.getByText("Birch Logistics")).toBeInTheDocument();
  expect(screen.getByText("harbor.example")).toBeInTheDocument();
});

test("a server failure shows an error instead of the table", async () => {
  fakeApi({ "GET /api/organizations": { status: 500, body: { detail: "Database is down" } } });
  renderList();
  expect(await screen.findByText("Database is down")).toBeInTheDocument();
});

test("an empty list says so", async () => {
  fakeApi({ "GET /api/organizations": [] });
  renderList();
  expect(await screen.findByText("No organizations yet.")).toBeInTheDocument();
});

test("search narrows the list by name, industry or website", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations": [harbor, birch] });
  renderList();
  await user.type(await screen.findByLabelText("Search organizations"), "health");
  expect(screen.getByText("Harbor Health")).toBeInTheDocument();
  expect(screen.queryByText("Birch Logistics")).not.toBeInTheDocument();
});

test("clicking a row opens the organization's page", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations": [harbor] });
  const { router } = renderList();
  await user.click(await screen.findByText("Harbor Health"));
  expect(router.state.location.pathname).toBe("/organizations/1");
});

test("Add organization sends the form and offers known industries", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/organizations": [harbor, birch],
    "POST /api/organizations": anOrganization({ id: 3, name: "Cedar Labs" }),
  });
  renderList();
  await user.click(await screen.findByRole("button", { name: "Add organization" }));
  const drawer = await screen.findByRole("dialog", { name: "Add organization" });
  expect(drawer.querySelector("datalist option[value='Healthcare']")).not.toBeNull();
  await user.type(within(drawer).getByLabelText("Name"), "Cedar Labs");
  await user.type(within(drawer).getByLabelText("Website"), "cedar.example");
  await user.click(within(drawer).getByRole("button", { name: "Add organization" }));
  expect(await screen.findByText("Cedar Labs added")).toBeInTheDocument();
  expect(sent("POST", "/api/organizations")).toEqual({
    name: "Cedar Labs",
    industry: null,
    website: "cedar.example",
    notes: null,
  });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("Edit saves changes, and a server field error shows on the field", async () => {
  const user = userEvent.setup();
  let attempts = 0;
  fakeApi({
    "GET /api/organizations": [harbor],
    "PUT /api/organizations/:id": () =>
      ++attempts === 1
        ? { status: 422, body: { detail: [{ loc: ["body", "name"], msg: "Value error, That name is taken" }] } }
        : harbor,
  });
  renderList();
  await user.click(await screen.findByRole("button", { name: "Edit Harbor Health" }));
  const drawer = await screen.findByRole("dialog", { name: "Edit organization" });
  expect(within(drawer).getByLabelText("Name")).toHaveValue("Harbor Health");
  await user.click(within(drawer).getByRole("button", { name: "Save changes" }));
  expect(await within(drawer).findByText("That name is taken")).toBeInTheDocument();

  await user.click(within(drawer).getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Changes saved")).toBeInTheDocument();
  expect(sent("PUT", "/api/organizations/1")).toMatchObject({ name: "Harbor Health", industry: "Healthcare" });
});

test("Cancel closes the drawer without saving", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations": [harbor] });
  renderList();
  await user.click(await screen.findByRole("button", { name: "Add organization" }));
  const drawer = await screen.findByRole("dialog", { name: "Add organization" });
  await user.click(within(drawer).getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(calls.some((c) => c.method === "POST")).toBe(false);
});

test("Delete says what happens to linked records, then removes the organization", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/organizations": [harbor],
    "GET /api/organizations/:id/delete-impact": { contacts_kept: 2, deals_kept: 1 },
    "DELETE /api/organizations/:id": { status: 204 },
  });
  renderList();
  await user.click(await screen.findByRole("button", { name: "Delete Harbor Health" }));
  const dialog = await screen.findByRole("alertdialog", { name: "Delete Harbor Health?" });
  expect(await within(dialog).findByText("Its 2 contacts and 1 deal will stay, with no organization.")).toBeVisible();
  await user.click(within(dialog).getByRole("button", { name: "Delete organization" }));
  expect(await screen.findByText("Harbor Health deleted")).toBeInTheDocument();
  expect(calls.some((c) => c.method === "DELETE" && c.path === "/api/organizations/1")).toBe(true);
});

test("a failed delete keeps the box open and says why", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/organizations": [harbor],
    "GET /api/organizations/:id/delete-impact": { contacts_kept: 0, deals_kept: 0 },
    "DELETE /api/organizations/:id": { status: 500, body: { detail: "Database is locked" } },
  });
  renderList();
  await user.click(await screen.findByRole("button", { name: "Delete Harbor Health" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(await within(dialog).findByText("Nothing else is linked to it.")).toBeVisible();
  await user.click(within(dialog).getByRole("button", { name: "Delete organization" }));
  expect(await screen.findByText("Database is locked")).toBeInTheDocument();
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
});

const rowNames = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.getAttribute("aria-label"));

test("a search with no matches can be cleared", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations": [harbor, birch] });
  renderList();
  await user.type(await screen.findByLabelText("Search organizations"), "zzz");
  expect(screen.getByText('No organizations match "zzz".')).toBeInTheDocument();
  // The empty state has its own "Clear search" button, beside the one in the search box.
  await user.click(screen.getByText("Clear search"));
  expect(rowNames()).toEqual(["Harbor Health", "Birch Logistics"]);
});

test("each column sorts the list, with blanks last", async () => {
  const user = userEvent.setup();
  const cedar = anOrganization({ id: 3, name: "Cedar Labs", industry: "Biotech", contact_count: 9, open_value: 500 });
  fakeApi({ "GET /api/organizations": [harbor, birch, cedar] });
  renderList();
  const sortBy = async (column: string) => user.click(await screen.findByRole("button", { name: column }));

  await sortBy("Open value");
  expect(rowNames()).toEqual(["Birch Logistics", "Cedar Labs", "Harbor Health"]);
  await sortBy("Open value");
  expect(rowNames()).toEqual(["Harbor Health", "Cedar Labs", "Birch Logistics"]);
  await sortBy("Industry");
  expect(rowNames()).toEqual(["Cedar Labs", "Harbor Health", "Birch Logistics"]);
  await sortBy("Contacts");
  expect(rowNames()).toEqual(["Harbor Health", "Birch Logistics", "Cedar Labs"]);
  await sortBy("Name");
  expect(rowNames()).toEqual(["Birch Logistics", "Cedar Labs", "Harbor Health"]);
  await sortBy("Website");
  await sortBy("Open deals");
  expect(rowNames()).toHaveLength(3);
});
