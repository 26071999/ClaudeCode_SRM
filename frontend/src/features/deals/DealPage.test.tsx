import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeApi, type Routes } from "../../test/fakeApi";
import { renderApp } from "../../test/render";
import { aDeal, aTimelineItem } from "../../test/samples";

const stageChange = aTimelineItem({
  id: 5,
  kind: "stage",
  type: "stage",
  description: "Moved from New to Proposal",
  from_stage: "new",
  to_stage: "proposal",
});
const detail = { ...aDeal(), timeline: [aTimelineItem(), stageChange] };

function serve(deal: object = detail, more: Routes = {}) {
  fakeApi({ "GET /api/deals/:id": deal, "GET /api/deals": [aDeal()], ...more });
}

test("shows the deal's facts, its links and its timeline", async () => {
  serve();
  await renderApp("/deals/1");
  const heading = await screen.findByRole("heading", { level: 1 });
  expect(heading).toHaveTextContent(detail.name);
  expect(within(heading).getByText("Proposal")).toBeInTheDocument();
  expect(within(heading).queryByText("Late")).not.toBeInTheDocument();
  expect(screen.getByText("Expected close")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Harbor Health" })).toHaveAttribute("href", "/organizations/1");
  expect(screen.getAllByRole("link", { name: "Dana Lee" })[0]).toHaveAttribute("href", "/contacts/1");
  const timeline = screen.getByRole("list", { name: "Timeline" });
  expect(within(timeline).getByText("Talked through the proposal")).toBeInTheDocument();
  expect(within(timeline).getByText("Moved from New to Proposal")).toBeInTheDocument();
});

test("a closed, unlinked deal says when it closed and shows dashes for the links", async () => {
  serve({
    ...detail,
    stage: "won",
    organization_id: null,
    organization_name: null,
    contact_id: null,
    contact_name: null,
    timeline: [],
  });
  await renderApp("/deals/1");
  expect(await screen.findByText("Closed on")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Harbor Health" })).not.toBeInTheDocument();
  expect(screen.getByText(/Nothing logged yet/)).toBeInTheDocument();
});

test("a late deal is marked late", async () => {
  serve({ ...detail, close_date: "2026-01-10", is_late: true });
  await renderApp("/deals/1");
  const heading = await screen.findByRole("heading", { level: 1 });
  expect(within(heading).getByText("Late")).toBeInTheDocument();
});

test("a deal that doesn't exist says so", async () => {
  fakeApi({ "GET /api/deals/:id": { status: 404, body: { detail: "Deal not found" } } });
  await renderApp("/deals/99");
  expect(await screen.findByText("This deal doesn't exist.")).toBeInTheDocument();
});

test("a server failure shows an error", async () => {
  fakeApi({ "GET /api/deals/:id": { status: 500, body: { detail: "Database is down" } } });
  await renderApp("/deals/1");
  expect(await screen.findByText("Couldn't load this.")).toBeInTheDocument();
  expect(screen.getByText("Database is down")).toBeInTheDocument();
});

test("Edit opens the deal in the drawer", async () => {
  const user = userEvent.setup();
  serve();
  await renderApp("/deals/1");
  await user.click(await screen.findByRole("button", { name: "Edit" }));
  const drawer = await screen.findByRole("dialog", { name: "Edit deal" });
  expect(within(drawer).getByLabelText("Deal name")).toHaveValue(detail.name);
});

test("Log activity opens the activity drawer", async () => {
  const user = userEvent.setup();
  serve();
  await renderApp("/deals/1");
  await user.click(await screen.findByRole("button", { name: "Log activity" }));
  expect(await screen.findByRole("dialog", { name: "Log activity" })).toBeInTheDocument();
});

test("deleting the deal goes back to the deals list", async () => {
  const user = userEvent.setup();
  serve(detail, {
    "GET /api/deals/:id/delete-impact": { stage_events_deleted: 1, activities_deleted: 0, activities_kept: 0 },
    "DELETE /api/deals/:id": { status: 204 },
  });
  const { router } = await renderApp("/deals/1");
  await user.click(await screen.findByRole("button", { name: "Delete" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(await within(dialog).findByText("Its 1 stage change will be deleted.")).toBeInTheDocument();
  await user.click(within(dialog).getByRole("button", { name: "Delete deal" }));
  expect(await screen.findByText(`${detail.name} deleted`)).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/deals");
});
