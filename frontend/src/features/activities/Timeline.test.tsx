import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toaster } from "sonner";
import { dateShort, toISODate } from "../../lib/format";
import { calls, fakeApi } from "../../test/fakeApi";
import { renderPage } from "../../test/render";
import { aContact, aDeal, aTimelineItem } from "../../test/samples";
import type { TimelineItem } from "./hooks";
import { Timeline } from "./Timeline";

/** A date `days` from today, so follow-up tags read the same whenever the tests run. */
function daysFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

function renderTimeline(items: TimelineItem[], page: "contact" | "deal" = "contact") {
  return renderPage(
    <>
      <Timeline items={items} page={page} />
      <Toaster />
    </>,
  );
}

const call = aTimelineItem();
const note = aTimelineItem({ id: 2, type: "note", description: "Sent the brochure", deal_id: null, deal_name: null });
const stageChange = aTimelineItem({
  id: 3,
  kind: "stage",
  type: "stage",
  description: "Moved to Proposal",
  from_stage: "qualified",
  to_stage: "proposal",
});

test("an empty timeline invites the first entry", () => {
  renderTimeline([]);
  expect(screen.getByText(/Nothing logged yet/)).toBeInTheDocument();
});

test("on a contact page each entry links to its deal", () => {
  renderTimeline([call, note, stageChange]);
  const timeline = screen.getByRole("list", { name: "Timeline" });
  expect(within(timeline).getAllByRole("listitem")).toHaveLength(3);
  const dealLinks = within(timeline).getAllByRole("link", { name: "Harbor Health rollout" });
  expect(dealLinks.map((link) => link.getAttribute("href"))).toEqual(["/deals/1", "/deals/1"]);
  expect(within(timeline).getByLabelText("Call")).toBeInTheDocument();
  expect(within(timeline).getByLabelText("Note")).toBeInTheDocument();
  expect(within(timeline).getByLabelText("Stage change")).toBeInTheDocument();
});

test("on a deal page each entry links to its contact", () => {
  renderTimeline([aTimelineItem({ type: "email" })], "deal");
  expect(screen.getByRole("link", { name: "Dana Lee" })).toHaveAttribute("href", "/contacts/1");
  expect(screen.getByLabelText("Email")).toBeInTheDocument();
});

test("stage changes can't be edited or deleted; activities can", () => {
  renderTimeline([call, stageChange]);
  expect(screen.getByRole("button", { name: "Edit activity: Talked through the proposal" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Moved to Proposal/ })).not.toBeInTheDocument();
});

test("follow-ups are tagged overdue, due soon or just due", () => {
  renderTimeline([
    aTimelineItem({ id: 11, description: "Late one", follow_up_date: daysFromToday(-3) }),
    aTimelineItem({ id: 12, description: "Soon one", follow_up_date: daysFromToday(2) }),
    aTimelineItem({ id: 13, description: "Later one", follow_up_date: daysFromToday(30) }),
    aTimelineItem({ id: 14, description: "Finished one", follow_up_date: daysFromToday(-3), done: true }),
  ]);
  expect(screen.getByText("3 days overdue")).toBeInTheDocument();
  expect(screen.getByText(`Due ${dateShort(daysFromToday(2))}`)).toBeInTheDocument();
  expect(screen.getByText(`Due ${dateShort(daysFromToday(30))}`)).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Done: Finished one" })).toBeChecked();
  expect(screen.getByText("Done")).toBeInTheDocument();
  expect(screen.getAllByText(/overdue/)).toHaveLength(1);
});

test("ticking Done saves it; unticking opens the follow-up again", async () => {
  const user = userEvent.setup();
  fakeApi({ "PATCH /api/activities/:id": { body: {} } });
  renderTimeline([
    aTimelineItem({ id: 21, description: "Open one", follow_up_date: daysFromToday(1) }),
    aTimelineItem({ id: 22, description: "Closed one", follow_up_date: daysFromToday(1), done: true }),
  ]);
  await user.click(screen.getByRole("checkbox", { name: "Done: Open one" }));
  expect(await screen.findByText("Follow-up marked done")).toBeInTheDocument();
  await user.click(screen.getByRole("checkbox", { name: "Done: Closed one" }));
  expect(await screen.findByText("Follow-up open again")).toBeInTheDocument();
  expect(calls.filter((c) => c.method === "PATCH")).toEqual([
    { method: "PATCH", path: "/api/activities/21", body: { done: true } },
    { method: "PATCH", path: "/api/activities/22", body: { done: false } },
  ]);
});

test("a failed Done says why", async () => {
  const user = userEvent.setup();
  fakeApi({ "PATCH /api/activities/:id": { status: 500, body: { detail: "Follow-up could not be saved" } } });
  renderTimeline([aTimelineItem({ follow_up_date: daysFromToday(1) })]);
  await user.click(screen.getByRole("checkbox", { name: /^Done:/ }));
  expect(await screen.findByText("Follow-up could not be saved")).toBeInTheDocument();
});

test("Edit opens the activity in a drawer and saves it", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/contacts": [aContact()],
    "GET /api/deals": [aDeal()],
    "PUT /api/activities/:id": { body: {} },
  });
  renderTimeline([call]);
  await user.click(screen.getByRole("button", { name: "Edit activity: Talked through the proposal" }));
  const drawer = await screen.findByRole("dialog", { name: "Edit activity" });
  expect(within(drawer).getByLabelText("Description")).toHaveValue("Talked through the proposal");
  expect(within(drawer).getByLabelText("When it happened")).toHaveValue("2026-06-10T10:00");
  expect(await within(drawer).findByRole("option", { name: "Dana Lee" })).toBeInTheDocument();
  await user.type(within(drawer).getByLabelText("Description"), " again");
  await user.click(within(drawer).getByRole("button", { name: "Save changes" }));

  expect(await screen.findByText("Changes saved")).toBeInTheDocument();
  expect(calls.find((c) => c.method === "PUT")).toEqual({
    method: "PUT",
    path: "/api/activities/1",
    body: {
      type: "call",
      description: "Talked through the proposal again",
      occurred_at: "2026-06-10T10:00",
      follow_up_date: null,
      contact_id: 1,
      deal_id: 1,
      done: false,
    },
  });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("Delete warns that an activity on a contact and a deal leaves both timelines", async () => {
  const user = userEvent.setup();
  fakeApi({ "DELETE /api/activities/:id": { status: 204 } });
  renderTimeline([call]);
  await user.click(screen.getByRole("button", { name: "Delete activity: Talked through the proposal" }));
  const dialog = await screen.findByRole("alertdialog", { name: "Delete this activity?" });
  expect(within(dialog).getByText(/both the contact's and the deal's timeline/)).toBeInTheDocument();
  await user.click(within(dialog).getByRole("button", { name: "Delete activity" }));
  expect(await screen.findByText("Activity deleted")).toBeInTheDocument();
  expect(calls.some((c) => c.method === "DELETE" && c.path === "/api/activities/1")).toBe(true);
});

test("a failed delete keeps the box open and says why", async () => {
  const user = userEvent.setup();
  fakeApi({ "DELETE /api/activities/:id": { status: 500, body: { detail: "Activity could not be deleted" } } });
  renderTimeline([note]);
  await user.click(screen.getByRole("button", { name: "Delete activity: Sent the brochure" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(within(dialog).getByText("It will be removed from the timeline.")).toBeInTheDocument();
  await user.click(within(dialog).getByRole("button", { name: "Delete activity" }));
  expect(await screen.findByText("Activity could not be deleted")).toBeInTheDocument();
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
});

test("Cancel closes the edit drawer without saving", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/contacts": [], "GET /api/deals": [] });
  renderTimeline([call]);
  await user.click(screen.getByRole("button", { name: "Edit activity: Talked through the proposal" }));
  const drawer = await screen.findByRole("dialog", { name: "Edit activity" });
  await user.click(within(drawer).getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(calls.some((c) => c.method === "PUT")).toBe(false);
});
