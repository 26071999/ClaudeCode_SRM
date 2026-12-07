import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toaster } from "sonner";
import { calls, fakeApi, type Handler } from "../../test/fakeApi";
import { renderPage } from "../../test/render";
import { DashboardPage } from "./DashboardPage";
import type { Dashboard } from "./hooks";

type FollowUp = Dashboard["follow_ups"][number];

const callDana: FollowUp = {
  id: 7,
  type: "call",
  description: "Call Dana about the renewal",
  follow_up_date: "2026-12-02",
  overdue: true,
  days_overdue: 5,
  due_soon: false,
  contact_id: 1,
  contact_name: "Dana Lee",
  deal_id: 3,
  deal_name: "Harbor Health rollout",
};

const sendQuote: FollowUp = {
  id: 8,
  type: "email",
  description: "Send the Birch quote",
  follow_up_date: "2026-12-09",
  overdue: false,
  days_overdue: 0,
  due_soon: true,
  contact_id: null,
  contact_name: null,
  deal_id: 4,
  deal_name: "Birch fleet deal",
};

/** A small dashboard as the server sends it, for a fixed "today" of Monday 7 December 2026. */
function aDashboard(over: Partial<Dashboard> = {}): Dashboard {
  return {
    today: "2026-12-07",
    tiles: {
      open_value: 48200,
      open_count: 3,
      expected_revenue: 21500,
      won_this_month: 9000,
      won_last_month: 6000,
      won_change_pct: 50,
      overdue_count: 1,
      oldest_overdue_days: 5,
      late_count: 2,
    },
    stages: [
      { stage: "new", count: 1, value: 8200, expected: 1640, share_pct: 17 },
      { stage: "qualified", count: 0, value: 0, expected: 0, share_pct: 0 },
      { stage: "proposal", count: 2, value: 40000, expected: 24000, share_pct: 83 },
      { stage: "negotiation", count: 0, value: 0, expected: 0, share_pct: 0 },
    ],
    months: [
      { month: "2026-11", label: "Nov", revenue_won: 6000, won_count: 1, lost_count: 2 },
      { month: "2026-12", label: "Dec", revenue_won: 9000, won_count: 2, lost_count: 0 },
    ],
    industries: {
      total: 15000,
      slices: [
        { name: "Healthcare", value: 9000, share_pct: 60 },
        { name: "Other", value: 6000, share_pct: 40 },
      ],
    },
    funnel: [
      { stage: "new", value: 80000, carried_pct: null },
      { stage: "qualified", value: 60000, carried_pct: 75 },
      { stage: "proposal", value: 30000, carried_pct: 50 },
      { stage: "won", value: 0, carried_pct: 0 },
    ],
    follow_ups: [callDana, sendQuote],
    recent: [
      {
        kind: "activity",
        id: 11,
        type: "note",
        description: "Met Dana for coffee",
        occurred_at: "2026-12-04T15:30:00",
        done: false,
        contact_id: 1,
        contact_name: "Dana Lee",
        deal_id: 3,
        deal_name: "Harbor Health rollout",
      },
      {
        kind: "stage",
        id: 12,
        type: "stage",
        description: "Moved from New to Proposal",
        occurred_at: "2026-12-03T09:05:00",
        done: false,
        from_stage: "new",
        to_stage: "proposal",
        contact_id: null,
        contact_name: null,
        deal_id: 4,
        deal_name: "Birch fleet deal",
      },
    ],
    ...over,
  };
}

function renderDashboard(dashboard: Dashboard = aDashboard(), markDone: Handler | object = { status: 200, body: {} }) {
  fakeApi({ "GET /api/dashboard": dashboard, "PATCH /api/activities/:id": markDone });
  return renderPage(
    <>
      <DashboardPage />
      <Toaster />
    </>,
  );
}

// jsdom does no layout, so it lacks scrolling and pointer capture (the page and sonner's toasts use both).
beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.setPointerCapture = vi.fn();
});
afterEach(() => {
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  Reflect.deleteProperty(Element.prototype, "setPointerCapture");
});

const panel = (title: string) => screen.getByRole("heading", { name: title }).closest("section") as HTMLElement;

test("shows a loading message, then the headline figures", async () => {
  renderDashboard();
  expect(screen.getByText(/Loading the dashboard/)).toBeInTheDocument();
  const summary = await screen.findByRole("region", { name: "Summary" });
  expect(within(summary).getByTestId("tile-open")).toHaveTextContent("$48,200");
  expect(within(summary).getByText("3 open deals")).toBeInTheDocument();
  expect(within(summary).getByTestId("tile-expected")).toHaveTextContent("$21,500");
  expect(within(summary).getByTestId("tile-won")).toHaveTextContent("$9,000");
  expect(within(summary).getByText("+50%")).toBeInTheDocument();
  expect(within(summary).getByText(/on November/)).toBeInTheDocument();
  expect(within(summary).getByTestId("tile-overdue")).toHaveTextContent("1");
  expect(within(summary).getByText("Oldest is 5 days late")).toBeInTheDocument();
  expect(within(summary).getByTestId("tagline")).toHaveTextContent("Two deals are past their close date.");
});

test("a server failure shows the error instead of the dashboard", async () => {
  fakeApi({ "GET /api/dashboard": { status: 500, body: { detail: "Database is down" } } });
  renderPage(<DashboardPage />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Database is down");
  expect(screen.queryByRole("region", { name: "Summary" })).not.toBeInTheDocument();
});

test("the headline tiles lead to the board, and the overdue tile jumps to the follow-ups", async () => {
  const user = userEvent.setup();
  const { router } = renderDashboard();
  await screen.findByRole("region", { name: "Summary" });

  await user.click(screen.getByRole("button", { name: /Follow-ups overdue/ }));
  expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toEqual([document.getElementById("followups")]);

  await user.click(screen.getByRole("link", { name: /Won this month/ }));
  expect(router.state.location.pathname).toBe("/pipeline");
  expect(router.state.location.hash).toBe("#won");
});

test("pipeline by stage links to the board", async () => {
  const { router } = renderDashboard();
  await screen.findByRole("heading", { name: "Pipeline by stage" });
  await userEvent.click(screen.getByRole("link", { name: "Open the board" }));
  expect(router.state.location.pathname).toBe("/pipeline");
});

test("the funnel shows the value that reached each stage and how much carried on", async () => {
  renderDashboard();
  await screen.findByRole("heading", { name: "Sales funnel" });
  const steps = screen.getAllByTestId("funnel-step");
  expect(steps.map((s) => s.textContent)).toEqual(["New$80,000", "Qualified$60,000", "Proposal$30,000", "Won$0"]);
  const funnel = screen.getByTestId("funnel");
  expect(within(funnel).getByText("75% carried on from New")).toBeInTheDocument();
  expect(within(funnel).getByText("50% carried on from Qualified")).toBeInTheDocument();
  expect(within(funnel).getByText("0% carried on from Proposal")).toBeInTheDocument();
});

test("follow-ups list each task with links to its contact and deal, and its due state", async () => {
  renderDashboard();
  const list = await screen.findByRole("list", { name: "Open follow-ups" });
  const [first, second] = within(list).getAllByTestId("follow-up");
  expect(within(first).getByRole("link", { name: "Dana Lee" })).toHaveAttribute("href", "/contacts/1");
  expect(within(first).getByRole("link", { name: "Harbor Health rollout" })).toHaveAttribute("href", "/deals/3");
  expect(within(first).getByText("5 days overdue")).toBeInTheDocument();
  expect(within(second).getByRole("link", { name: "Birch fleet deal" })).toHaveAttribute("href", "/deals/4");
  expect(within(second).queryByRole("link", { name: "Dana Lee" })).not.toBeInTheDocument();
  expect(within(second).getByText("Due Dec 9")).toBeInTheDocument();
  expect(within(panel("Follow-ups")).getByText("1 overdue")).toBeInTheDocument();
});

test("Mark done saves the follow-up as done, and Undo reopens it", async () => {
  const user = userEvent.setup();
  renderDashboard();
  await user.click(await screen.findByRole("checkbox", { name: "Mark done: Call Dana about the renewal" }));

  expect(await screen.findByText("Marked done: Call Dana about the renewal")).toBeInTheDocument();
  expect(calls).toContainEqual({ method: "PATCH", path: "/api/activities/7", body: { done: true } });

  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(calls).toContainEqual({ method: "PATCH", path: "/api/activities/7", body: { done: false } });
});

test("a failed Mark done says why", async () => {
  const user = userEvent.setup();
  renderDashboard(aDashboard(), { status: 404, body: { detail: "That activity no longer exists." } });
  await user.click(await screen.findByRole("checkbox", { name: "Mark done: Send the Birch quote" }));
  expect(await screen.findByText("That activity no longer exists.")).toBeInTheDocument();
});

test("recent activity lists the latest events with links and times", async () => {
  renderDashboard();
  const list = await screen.findByRole("list", { name: "Recent activity" });
  const [note, stage] = within(list).getAllByTestId("recent-item");
  expect(note).toHaveTextContent("Met Dana for coffee");
  expect(note).toHaveTextContent("Dec 4, 3:30 PM");
  expect(within(note).getByRole("link", { name: "Dana Lee" })).toHaveAttribute("href", "/contacts/1");
  expect(within(note).getByRole("link", { name: "Harbor Health rollout" })).toHaveAttribute("href", "/deals/3");
  expect(stage).toHaveTextContent("Moved from New to Proposal");
  expect(within(stage).getAllByRole("link")).toHaveLength(1);
});

test("a fresh account shows friendly empty states", async () => {
  renderDashboard(
    aDashboard({
      tiles: {
        open_value: 0,
        open_count: 0,
        expected_revenue: 0,
        won_this_month: 0,
        won_last_month: 0,
        won_change_pct: null,
        overdue_count: 0,
        oldest_overdue_days: null,
        late_count: 0,
      },
      industries: { total: 0, slices: [] },
      funnel: [{ stage: "new", value: 0, carried_pct: null }],
      follow_ups: [],
      recent: [],
    }),
  );
  const summary = await screen.findByRole("region", { name: "Summary" });
  expect(within(summary).getByText("Nothing won in November")).toBeInTheDocument();
  expect(within(summary).getByText("All on time")).toBeInTheDocument();
  expect(within(summary).getByText("Every open deal is on schedule.")).toBeInTheDocument();
  expect(screen.getByText("No open follow-ups. Add one when you log an activity.")).toBeInTheDocument();
  expect(within(panel("Follow-ups")).queryByText(/overdue/)).not.toBeInTheDocument();
  expect(screen.getByText("Nothing has happened yet.")).toBeInTheDocument();
  expect(screen.getByText("No deals won in the last 12 months yet.")).toBeInTheDocument();
});
