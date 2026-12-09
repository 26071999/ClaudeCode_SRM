import { expect, test } from "./fixtures";
import { api, dollars, drawer, uid } from "./helpers";

type Dash = {
  tiles: { open_value: number; expected_revenue: number; won_this_month: number; overdue_count: number };
  months: { revenue_won: number }[];
  industries: { total: number };
};

test("tiles match the API, and marking a deal Won updates them", async ({ page }) => {
  await page.goto("/");
  const d = await api<Dash>(page, "/api/dashboard");
  expect(dollars(await page.getByTestId("tile-open").textContent())).toBe(Math.round(d.tiles.open_value));
  expect(dollars(await page.getByTestId("tile-expected").textContent())).toBe(Math.round(d.tiles.expected_revenue));
  expect(dollars(await page.getByTestId("tile-won").textContent())).toBe(Math.round(d.tiles.won_this_month));
  expect(dollars(await page.getByTestId("tile-overdue").textContent())).toBe(d.tiles.overdue_count);

  // The pie total equals the 12-month revenue total.
  expect(d.industries.total).toBeCloseTo(
    d.months.reduce((t, m) => t + m.revenue_won, 0),
    2,
  );

  const deal = await (
    await page.request.post("/api/deals", { data: { name: `Big win ${uid()}`, stage: "negotiation", value: 5000 } })
  ).json();
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Edit" }).first().click();
  await drawer(page).getByLabel("Stage", { exact: true }).selectOption({ label: "Won" });
  await drawer(page).getByRole("button", { name: "Save changes" }).click();
  await expect(drawer(page)).toBeHidden();

  await page.goto("/");
  await expect(page.getByTestId("tile-won")).toHaveText(
    new RegExp(`\\$${(Math.round(d.tiles.won_this_month) + 5000).toLocaleString("en-US")}`),
  );
  const lastMonth = d.months[d.months.length - 1].revenue_won + 5000;
  await expect(page.getByTestId("revenue-chart")).toContainText(`$${Math.round(lastMonth).toLocaleString("en-US")}`);
});

test("tiles and stage bar open the board at the right column", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("tile-open").click();
  await expect(page).toHaveURL(/\/pipeline$/);
  await page.goto("/");
  await page.getByText("Won this month").click();
  await expect(page).toHaveURL(/\/pipeline#won$/);
  await page.goto("/");
  await page.getByRole("link", { name: /^Proposal: / }).click();
  await expect(page).toHaveURL(/\/pipeline#proposal$/);
  await expect(page.locator("#proposal header")).toBeVisible();
});

test("names in follow-ups and recent activity open their records", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("list", { name: "Open follow-ups" }).getByRole("link").first().click();
  await expect(page).toHaveURL(/\/(contacts|deals)\/\d+$/);
  await page.goto("/");
  await page.getByRole("list", { name: "Recent activity" }).getByRole("link").first().click();
  await expect(page).toHaveURL(/\/(contacts|deals)\/\d+$/);
});

test("charts: funnel bars, tooltips and pie hover", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("funnel-step")).toHaveCount(5);

  for (const id of ["revenue-chart", "wonlost-chart"]) {
    const chart = page.getByTestId(id);
    await chart.scrollIntoViewIfNeeded();
    const box = (await chart.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.6, { steps: 5 });
    await expect(chart.getByRole("tooltip")).toBeVisible();
  }

  const centre = page.getByTestId("pie-centre");
  await expect(centre).toContainText("Total won");
  await page.getByRole("list", { name: "Industries" }).getByRole("listitem").first().hover();
  await expect(centre).not.toContainText("Total won");
  await expect(centre).toContainText("% of revenue");
});

test.describe("at the 1280px minimum width with the sidebar expanded", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("tile figures stay inside their tiles and the industry legend keeps its names", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Main" })).toHaveAttribute("data-state", "expanded");
    for (const id of ["tile-open", "tile-expected", "tile-won", "tile-overdue"]) {
      const figure = page.getByTestId(id);
      await expect(figure).toBeVisible();
      // A figure wider than its box spills out of the tile.
      expect(await figure.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    const legend = page.getByRole("list", { name: "Industries" });
    await expect(legend.getByTestId("industry-name").first()).toBeVisible();
    for (const name of await legend.getByTestId("industry-name").all()) {
      expect(await name.evaluate((el) => el.clientWidth >= el.scrollWidth && el.clientWidth > 0)).toBe(true);
    }
    // Nothing on the page is wider than the main area.
    expect(await page.locator("main").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
});
