import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toaster } from "sonner";
import { calls, fakeApi } from "../../test/fakeApi";
import { renderPage } from "../../test/render";
import { aContact, anOrganization } from "../../test/samples";
import { ContactsPage } from "./ContactsPage";

const dana = aContact();
const omar = aContact({
  id: 2,
  name: "Omar Haddad",
  status: "lead",
  organization_id: null,
  organization_name: null,
  job_title: null,
  email: null,
  phone: null,
});
const priya = aContact({ id: 3, name: "Priya Shah", status: "qualified", email: "priya@birch.example" });
const harbor = anOrganization();

function renderList() {
  return renderPage(
    <>
      <ContactsPage />
      <Toaster />
    </>,
    { url: "/contacts", path: "/contacts" },
  );
}

const rowNames = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.getAttribute("aria-label"));

const sent = (method: string, path: string) => calls.find((c) => c.method === method && c.path === path)?.body;

test("lists the contacts with their organization and status", async () => {
  fakeApi({ "GET /api/contacts": [dana, omar] });
  renderList();
  expect(await screen.findByText("Dana Lee")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Harbor Health" })).toHaveAttribute("href", "/organizations/1");
  expect(screen.getByText("Customer")).toBeInTheDocument();
  expect(screen.getByText("Omar Haddad")).toBeInTheDocument();
});

test("a server failure shows an error instead of the table", async () => {
  fakeApi({ "GET /api/contacts": { status: 500, body: { detail: "Database is down" } } });
  renderList();
  expect(await screen.findByText("Database is down")).toBeInTheDocument();
});

test("the status filter shows counts and narrows the list", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/contacts": [dana, omar, priya] });
  renderList();
  const filter = await screen.findByRole("radiogroup", { name: "Filter by status" });
  expect(within(filter).getByRole("radio", { name: /^All\s*3$/ })).toBeChecked();

  await user.click(within(filter).getByRole("radio", { name: /^Leads\s*1$/ }));
  expect(rowNames()).toEqual(["Omar Haddad"]);
  await user.click(within(filter).getByRole("radio", { name: /^Qualified\s*1$/ }));
  expect(rowNames()).toEqual(["Priya Shah"]);
  await user.click(within(filter).getByRole("radio", { name: /^All\s*3$/ }));
  expect(rowNames()).toHaveLength(3);
});

test("a status with no contacts says so", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/contacts": [dana] });
  renderList();
  await user.click(await screen.findByRole("radio", { name: /^Leads\s*0$/ }));
  expect(screen.getByText("No leads yet.")).toBeInTheDocument();
});

test("no contacts at all says so", async () => {
  fakeApi({ "GET /api/contacts": [] });
  renderList();
  expect(await screen.findByText("No contacts yet.")).toBeInTheDocument();
});

test("search finds contacts by email too", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/contacts": [dana, omar, priya] });
  renderList();
  await user.type(await screen.findByLabelText("Search contacts"), "birch");
  expect(rowNames()).toEqual(["Priya Shah"]);
});

test("each column sorts the list", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/contacts": [dana, omar, priya] });
  renderList();
  const sortBy = async (column: string) => user.click(await screen.findByRole("button", { name: column }));

  await sortBy("Status");
  expect(rowNames()).toEqual(["Omar Haddad", "Priya Shah", "Dana Lee"]);
  await sortBy("Organization");
  expect(rowNames().at(-1)).toBe("Omar Haddad");
  for (const column of ["Name", "Job title", "Email", "Phone"]) await sortBy(column);
  expect(rowNames()).toHaveLength(3);
});

test("clicking a row opens the contact's page", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/contacts": [dana] });
  const { router } = renderList();
  await user.click(await screen.findByText("Dana Lee"));
  expect(router.state.location.pathname).toBe("/contacts/1");
});

test("Add contact sends the form", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/contacts": [dana],
    "GET /api/organizations": [harbor],
    "POST /api/contacts": aContact({ id: 4, name: "Lena Ortiz" }),
  });
  renderList();
  await user.click(await screen.findByRole("button", { name: "Add contact" }));
  const drawer = await screen.findByRole("dialog", { name: "Add contact" });
  await user.type(within(drawer).getByLabelText("Name"), "Lena Ortiz");
  await user.selectOptions(within(drawer).getByLabelText("Status"), "qualified");
  await user.selectOptions(await within(drawer).findByLabelText("Organization"), "Harbor Health");
  await user.type(within(drawer).getByLabelText("Email"), "lena@harbor.example");
  await user.click(within(drawer).getByRole("button", { name: "Add contact" }));

  expect(await screen.findByText("Lena Ortiz added")).toBeInTheDocument();
  expect(sent("POST", "/api/contacts")).toEqual({
    name: "Lena Ortiz",
    status: "qualified",
    organization_id: 1,
    job_title: null,
    email: "lena@harbor.example",
    phone: null,
  });
});

test("Edit shows the contact's values, and a server field error shows on the field", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/contacts": [dana],
    "GET /api/organizations": [harbor],
    "PUT /api/contacts/:id": {
      status: 422,
      body: { detail: [{ loc: ["body", "email"], msg: "Value error, That email is already used" }] },
    },
  });
  renderList();
  await user.click(await screen.findByRole("button", { name: "Edit Dana Lee" }));
  const drawer = await screen.findByRole("dialog", { name: "Edit contact" });
  expect(within(drawer).getByLabelText("Email")).toHaveValue("dana.lee@harbor.example");
  expect(within(drawer).getByLabelText("Job title")).toHaveValue("Operations Director");
  await user.click(within(drawer).getByRole("button", { name: "Save changes" }));
  expect(await within(drawer).findByText("That email is already used")).toBeInTheDocument();
});

test("a server error that isn't about a field shows as a message", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/contacts": [dana],
    "PUT /api/contacts/:id": { status: 500, body: { detail: "The server is restarting" } },
  });
  renderList();
  await user.click(await screen.findByRole("button", { name: "Edit Dana Lee" }));
  const drawer = await screen.findByRole("dialog", { name: "Edit contact" });
  await user.click(within(drawer).getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("The server is restarting")).toBeInTheDocument();
  expect(screen.getByRole("dialog", { name: "Edit contact" })).toBeInTheDocument();
});

test("Delete says what happens to linked records, then removes the contact", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/contacts": [dana],
    "GET /api/contacts/:id/delete-impact": { deals_kept: 1, activities_deleted: 2, activities_kept: 1 },
    "DELETE /api/contacts/:id": { status: 204 },
  });
  renderList();
  await user.click(await screen.findByRole("button", { name: "Delete Dana Lee" }));
  const dialog = await screen.findByRole("alertdialog", { name: "Delete Dana Lee?" });
  expect(
    await within(dialog).findByText(
      "Its 1 deal will stay, with no main contact. 2 activities linked only to this contact will be deleted. " +
        "1 activity also linked to a deal will stay on that deal.",
    ),
  ).toBeVisible();
  await user.click(within(dialog).getByRole("button", { name: "Delete contact" }));
  expect(await screen.findByText("Dana Lee deleted")).toBeInTheDocument();
  expect(calls.some((c) => c.method === "DELETE" && c.path === "/api/contacts/1")).toBe(true);
});

test("a failed delete keeps the box open and says why", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/contacts": [dana],
    "GET /api/contacts/:id/delete-impact": { deals_kept: 0, activities_deleted: 0, activities_kept: 0 },
    "DELETE /api/contacts/:id": { status: 500, body: { detail: "Database is locked" } },
  });
  renderList();
  await user.click(await screen.findByRole("button", { name: "Delete Dana Lee" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(await within(dialog).findByText("Nothing else is linked to this contact.")).toBeVisible();
  await user.click(within(dialog).getByRole("button", { name: "Delete contact" }));
  expect(await screen.findByText("Database is locked")).toBeInTheDocument();
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
});

test("Cancel closes the drawer without saving", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/contacts": [dana], "GET /api/organizations": [] });
  renderList();
  await user.click(await screen.findByRole("button", { name: "Add contact" }));
  const drawer = await screen.findByRole("dialog", { name: "Add contact" });
  await user.click(within(drawer).getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(calls.some((c) => c.method === "POST")).toBe(false);
});
