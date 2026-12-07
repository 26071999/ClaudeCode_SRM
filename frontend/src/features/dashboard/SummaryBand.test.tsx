import { screen } from "@testing-library/react";
import { renderPage } from "../../test/render";
import type { Dashboard } from "./hooks";
import { SummaryBand } from "./SummaryBand";

const tiles: Dashboard["tiles"] = {
  open_value: 12000,
  open_count: 1,
  expected_revenue: 7200,
  won_this_month: 3000,
  won_last_month: 4000,
  won_change_pct: -25,
  overdue_count: 0,
  oldest_overdue_days: null,
  late_count: 1,
};

const dashboard = { today: "2026-12-07", tiles } as Dashboard;

test("greets by time of day with today's date", () => {
  renderPage(<SummaryBand data={dashboard} now={new Date(2026, 11, 7, 19, 30)} />);
  expect(screen.getByRole("heading", { name: "Good evening" })).toBeInTheDocument();
  expect(screen.getByText("Monday, December 7")).toBeInTheDocument();
  expect(screen.getByText("One deal is past its close date.")).toBeInTheDocument();
});

test("a drop in won revenue shows as a minus on last month, and one deal reads singular", () => {
  renderPage(<SummaryBand data={dashboard} now={new Date(2026, 11, 7, 9)} />);
  expect(screen.getByText("-25%")).toBeInTheDocument();
  expect(screen.getByText(/on November/)).toBeInTheDocument();
  expect(screen.getByText("1 open deal")).toBeInTheDocument();
  expect(screen.getByTestId("tile-overdue")).toHaveTextContent("0");
});
