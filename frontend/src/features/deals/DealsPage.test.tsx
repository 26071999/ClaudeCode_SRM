import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { calls, fakeApi, type Routes } from "../../test/fakeApi";
import { renderApp } from "../../test/render";
import { aContact, aDeal, anOrganization } from "../../test/samples";

const rollout = aDeal();
const renewal = aDeal({
  id: 2,
  name: "Birch renewal",
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage: "new",
  value: 500,
  probability: 20,
  expected_revenue: 100,
  close_date: "2026-01-10",
  is_late: true,
});
const undated = aDeal({ id: 3, name: "Cedar pilot", stage: "won", value: 9000, close_date: null });

function serve(more: Routes = {}) {
  fakeApi({
    "GET /api/deals": [rollout, renewal, undated],
    "GET /api/organizations": [anOrganization()],
    "GET /api/contacts": [aContact()],
    ...more,
  });
}

/** The deal names in table order. */
const rowNames = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((r) => r.getAttribute("aria-label"));

async function openDeals() {
  const view = await renderApp("/deals");
  await screen.findByRole("row", { name: rollout.name });
  return view;
}

test("lists every deal with its links, and marks late ones", async () => {
  serve();
  await openDeals();
  const harbor = screen.getByRole("row", { name: rollout.name });
  expect(within(harbor).getByText("Proposal")).toBeInTheDocument();
  expect(within(harbor).getByRole("link", { name: "Harbor Health" })).toHaveAttribute("href", "/organizations/1");
  expect(within(harbor).getByRole("link", { name: "Dana Lee" })).toHaveAttribute("href", "/contacts/1");
  expect(within(harbor).queryByText("Late")).not.toBeInTheDocument();
  expect(within(screen.getByRole("row", { name: renewal.name })).getByText("Late")).toBeInTheDocument();
});

test("search narrows the table, and an empty result offers to clear it", async () => {
  const user = userEvent.setup();
  serve();
  await openDeals();
  const search = screen.getByPlaceholderText("Search deals");
  await user.type(search, "birch");
  expect(rowNames()).toEqual([renewal.name]);
  await user.clear(search);
  await user.type(search, "nothing like this");
  expect(screen.getByText(/No deals match/)).toBeInTheDocument();
  await user.click(screen.getByText("Clear search"));
  expect(rowNames()).toHaveLength(3);
});

test("column headers sort the table, by stage in pipeline order", async () => {
  const user = userEvent.setup();
  serve();
  await openDeals();
  await user.click(screen.getByRole("button", { name: "Value" }));
  expect(rowNames()).toEqual([renewal.name, undated.name, rollout.name]);
  await user.click(screen.getByRole("button", { name: "Stage" }));
  expect(rowNames()).toEqual([renewal.name, rollout.name, undated.name]);
  await user.click(screen.getByRole("button", { name: "Close date" }));
  expect(rowNames()).toEqual([renewal.name, rollout.name, undated.name]);
});

test("text and number columns sort too, with unlinked deals last", async () => {
  const user = userEvent.setup();
  serve();
  await openDeals();
  await user.click(screen.getByRole("button", { name: "Name" }));
  expect(rowNames()).toEqual([renewal.name, undated.name, rollout.name]);
  await user.click(screen.getByRole("button", { name: "Organization" }));
  expect(rowNames().at(-1)).toBe(renewal.name);
  await user.click(screen.getByRole("button", { name: "Main contact" }));
  expect(rowNames().at(-1)).toBe(renewal.name);
  await user.click(screen.getByRole("button", { name: "Probability" }));
  expect(rowNames()[0]).toBe(renewal.name);
  await user.click(screen.getByRole("button", { name: "Expected" }));
  expect(rowNames()[0]).toBe(renewal.name);
});

test("clicking a row opens the deal", async () => {
  const user = userEvent.setup();
  serve();
  const { router } = await openDeals();
  await user.click(screen.getByRole("row", { name: rollout.name }));
  expect(router.state.location.pathname).toBe("/deals/1");
});

test("a server failure shows an error instead of the table", async () => {
  fakeApi({ "GET /api/deals": { status: 500, body: { detail: "Database is down" } } });
  await renderApp("/deals");
  expect(await screen.findByText("Database is down")).toBeInTheDocument();
});

test("the Deals page has no Add deal button of its own", async () => {
  serve();
  await openDeals();
  const main = screen.getByRole("main");
  const outsideTopBar = within(main)
    .getAllByRole("button", { name: "Add deal" })
    .filter((b) => !b.closest("main > header"));
  expect(outsideTopBar).toEqual([]);
});

test("the top bar's Add deal sends the new deal and says where it went", async () => {
  const user = userEvent.setup();
  serve({ "POST /api/deals": aDeal({ id: 9, name: "Oak expansion", stage: "new" }) });
  await openDeals();
  await user.click(
    within(document.querySelector<HTMLElement>("main > header")!).getByRole("button", { name: "Add deal" }),
  );
  const drawer = await screen.findByRole("dialog", { name: "Add deal" });
  await user.type(within(drawer).getByLabelText("Deal name"), "Oak expansion");
  await user.type(within(drawer).getByLabelText("Value (USD)"), "2500");
  await user.selectOptions(within(drawer).getByLabelText("Organization"), "Harbor Health");
  await user.selectOptions(within(drawer).getByLabelText("Main contact"), "Dana Lee (Harbor Health)");
  await user.click(within(drawer).getByRole("button", { name: "Add deal" }));
  expect(await screen.findByText("Oak expansion added to New")).toBeInTheDocument();
  expect(calls.find((c) => c.method === "POST")?.body).toEqual({
    name: "Oak expansion",
    organization_id: 1,
    contact_id: 1,
    stage: "new",
    value: 2500,
  });
});

test("moving a deal to another stage leaves probability to the server and says the new one", async () => {
  const user = userEvent.setup();
  serve({
    "PUT /api/deals/:id": ({ body }: { body: unknown }) => ({ ...rollout, ...(body as object), probability: 100 }),
  });
  await openDeals();
  await user.click(screen.getByRole("button", { name: `Edit ${rollout.name}` }));
  const drawer = await screen.findByRole("dialog", { name: "Edit deal" });
  expect(within(drawer).getByLabelText("Deal name")).toHaveValue(rollout.name);
  await user.selectOptions(within(drawer).getByLabelText("Stage"), "won");
  await user.click(within(drawer).getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText(`${rollout.name} moved to Won. Probability is now 100%.`)).toBeInTheDocument();
  const put = calls.find((c) => c.method === "PUT");
  expect(put?.path).toBe("/api/deals/1");
  expect(put?.body).toMatchObject({ stage: "won" });
  expect(put?.body).not.toHaveProperty("probability");
});

test("saving without a stage change just confirms it", async () => {
  const user = userEvent.setup();
  serve({ "PUT /api/deals/:id": ({ body }: { body: unknown }) => ({ ...rollout, ...(body as object) }) });
  await openDeals();
  await user.click(screen.getByRole("button", { name: `Edit ${rollout.name}` }));
  const drawer = await screen.findByRole("dialog", { name: "Edit deal" });
  await user.click(within(drawer).getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Changes saved")).toBeInTheDocument();
  expect(screen.queryByRole("dialog", { name: "Edit deal" })).not.toBeInTheDocument();
});

test("the server's field errors show on the form, which stays open", async () => {
  const user = userEvent.setup();
  serve({
    "PUT /api/deals/:id": {
      status: 422,
      body: { detail: [{ loc: ["body", "value"], msg: "Value error, Value is too large" }] },
    },
  });
  await openDeals();
  await user.click(screen.getByRole("button", { name: `Edit ${rollout.name}` }));
  const drawer = await screen.findByRole("dialog", { name: "Edit deal" });
  await user.click(within(drawer).getByRole("button", { name: "Save changes" }));
  expect(await within(drawer).findByText("Value is too large")).toBeInTheDocument();
  expect(within(drawer).getByLabelText("Value (USD)")).toHaveAttribute("aria-invalid", "true");
});

test("Cancel closes the drawer without saving", async () => {
  const user = userEvent.setup();
  serve();
  await openDeals();
  await user.click(screen.getByRole("button", { name: `Edit ${rollout.name}` }));
  const drawer = await screen.findByRole("dialog", { name: "Edit deal" });
  await user.click(within(drawer).getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog", { name: "Edit deal" })).not.toBeInTheDocument();
  expect(calls.some((c) => c.method === "PUT")).toBe(false);
});

test("Delete says what goes with the deal, then removes it", async () => {
  const user = userEvent.setup();
  serve({
    "GET /api/deals/:id/delete-impact": { stage_events_deleted: 2, activities_deleted: 1, activities_kept: 1 },
    "DELETE /api/deals/:id": { status: 204 },
  });
  await openDeals();
  await user.click(screen.getByRole("button", { name: `Delete ${renewal.name}` }));
  const dialog = await screen.findByRole("alertdialog", { name: `Delete ${renewal.name}?` });
  expect(
    await within(dialog).findByText(
      "1 activity linked only to this deal and its 2 stage changes will be deleted. " +
        "1 activity also linked to a contact will stay on that contact.",
    ),
  ).toBeInTheDocument();
  await user.click(within(dialog).getByRole("button", { name: "Delete deal" }));
  expect(await screen.findByText(`${renewal.name} deleted`)).toBeInTheDocument();
  expect(calls.some((c) => c.method === "DELETE" && c.path === "/api/deals/2")).toBe(true);
});

test("a failed delete shows the reason and keeps the box open", async () => {
  const user = userEvent.setup();
  serve({
    "GET /api/deals/:id/delete-impact": { stage_events_deleted: 0, activities_deleted: 0, activities_kept: 0 },
    "DELETE /api/deals/:id": { status: 500, body: { detail: "Database is locked" } },
  });
  await openDeals();
  await user.click(screen.getByRole("button", { name: `Delete ${renewal.name}` }));
  const dialog = await screen.findByRole("alertdialog");
  expect(await within(dialog).findByText("Nothing else is linked to this deal.")).toBeInTheDocument();
  await user.click(within(dialog).getByRole("button", { name: "Delete deal" }));
  expect(await screen.findByText("Database is locked")).toBeInTheDocument();
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
});
