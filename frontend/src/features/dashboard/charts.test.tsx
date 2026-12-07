import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Dashboard } from "./hooks";
import { IndustryPie } from "./IndustryPie";
import { RevenueLine } from "./RevenueLine";
import { WonLostBars } from "./WonLostBars";

// Charts size themselves to their box. jsdom does no layout, so give every box a size
// and a ResizeObserver that never fires, or the charts would draw nothing.
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(250);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const months: Dashboard["months"] = [
  { month: "2026-10", label: "Oct", revenue_won: 4000, won_count: 1, lost_count: 0 },
  { month: "2026-11", label: "Nov", revenue_won: 6000, won_count: 1, lost_count: 2 },
  { month: "2026-12", label: "Dec", revenue_won: 9500, won_count: 2, lost_count: 1 },
];

const industries: Dashboard["industries"] = {
  total: 19500,
  slices: [
    { name: "Healthcare", value: 9500, share_pct: 48.7 },
    { name: "Logistics", value: 6000, share_pct: 30.8 },
    { name: "Other", value: 4000, share_pct: 20.5 },
  ],
};

/** Moves the pointer across a chart to the given x, as a user hovering a month would. */
async function hoverChartAt(chart: HTMLElement, clientX: number) {
  const surface = chart.querySelector(".recharts-wrapper") as HTMLElement;
  await userEvent.pointer({ target: surface, coords: { clientX, clientY: 120 } });
}

describe("revenue won by month", () => {
  test("totals the year and labels the latest month's figure", () => {
    render(<RevenueLine months={months} />);
    expect(screen.getByText("$19,500 in the last 12 months")).toBeInTheDocument();
    const chart = screen.getByTestId("revenue-chart");
    expect(within(chart).getByText("$9,500")).toBeInTheDocument();
    expect(within(chart).getByText("Oct")).toBeInTheDocument();
    expect(within(chart).getByText("Dec")).toBeInTheDocument();
  });

  test("hovering a month shows its revenue and deal count", async () => {
    render(<RevenueLine months={months} />);
    const chart = screen.getByTestId("revenue-chart");
    await hoverChartAt(chart, 300);
    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveTextContent("November 2026");
    expect(tooltip).toHaveTextContent("Revenue won$6,000");
    expect(tooltip).toHaveTextContent("Deals won1");
  });
});

describe("deals won and lost", () => {
  test("has a legend for both series and a bar per month", () => {
    render(<WonLostBars months={months} />);
    expect(screen.getByRole("heading", { name: "Deals won and lost" })).toBeInTheDocument();
    expect(screen.getByText("Won")).toBeInTheDocument();
    expect(screen.getByText("Lost")).toBeInTheDocument();
    expect(within(screen.getByTestId("wonlost-chart")).getByText("Nov")).toBeInTheDocument();
  });

  test("hovering a month shows how many deals were won and lost", async () => {
    render(<WonLostBars months={months} />);
    await hoverChartAt(screen.getByTestId("wonlost-chart"), 300);
    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveTextContent("November 2026");
    expect(tooltip).toHaveTextContent("Won1");
    expect(tooltip).toHaveTextContent("Lost2");
  });
});

describe("revenue won by industry", () => {
  test("lists each industry with its revenue and share, and the total in the centre", () => {
    render(<IndustryPie pie={industries} />);
    const legend = screen.getByRole("list", { name: "Industries" });
    expect(
      within(legend)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual(["Healthcare$9,50049%", "Logistics$6,00031%", "Other$4,00021%"]);
    expect(screen.getByTestId("pie-centre")).toHaveTextContent("Total won$19.5klast 12 months");
  });

  test("hovering an industry in the legend shows it in the centre, and leaving restores the total", async () => {
    const user = userEvent.setup();
    render(<IndustryPie pie={industries} />);
    const centre = screen.getByTestId("pie-centre");

    const logistics = screen.getByText("Logistics");
    await user.hover(logistics);
    expect(centre).toHaveTextContent("Logistics$6k31% of revenue");

    await user.unhover(logistics);
    expect(centre).toHaveTextContent("Total won$19.5klast 12 months");
  });

  test("hovering a slice of the pie shows that industry in the centre", async () => {
    const user = userEvent.setup();
    render(<IndustryPie pie={industries} />);
    // The chart swaps a hovered slice for a new element, so look it up again each time, and point
    // at the new one before moving away (the test pointer would otherwise leave the old, removed one).
    const slice = (name: string) =>
      screen.getByTestId("industry-pie").querySelector(`.recharts-pie-sector path[name="${name}"]`) as Element;

    await user.hover(slice("Healthcare"));
    expect(screen.getByTestId("pie-centre")).toHaveTextContent("Healthcare$9.5k49% of revenue");

    await user.hover(slice("Healthcare"));
    await user.hover(screen.getByRole("heading", { name: "Revenue won by industry" }));
    expect(screen.getByTestId("pie-centre")).toHaveTextContent("Total won");
  });

  test("with nothing won yet, says so instead of drawing an empty pie", () => {
    render(<IndustryPie pie={{ total: 0, slices: [] }} />);
    expect(screen.getByText("No deals won in the last 12 months yet.")).toBeInTheDocument();
    expect(screen.queryByTestId("industry-pie")).not.toBeInTheDocument();
  });
});
