import { expect, test } from "./fixtures";
import { api, card, cardNames, column, columnCards, drag, drop, dollars, drawer } from "./helpers";

type DealRow = { id: number; name: string; stage: string; probability: number };

test.describe.configure({ mode: "serial" });

test("dragging to another column changes stage, probability and totals at once", async ({ page }) => {
  await page.goto("/pipeline");
  const expected = page.getByTestId("open-expected");
  const before = dollars(await expected.textContent());
  const proposalBefore = dollars(await column(page, "proposal").getByTestId("column-value").textContent());

  await drag(page, card(page, "Treasury reports"), columnCards(page, "proposal").first());
  // Still held: the totals have already moved.
  await expect(page.getByTestId("drop-slot")).toBeVisible();
  expect(dollars(await expected.textContent())).toBe(before - 27_000 * 0.2); // 80% -> 60% of $27,000
  expect(dollars(await column(page, "proposal").getByTestId("column-value").textContent())).toBe(
    proposalBefore + 27_000,
  );
  await expect(page.getByRole("link", { name: /^Proposal: / }).first()).toBeVisible();
  await drop(page);

  await expect(page.getByText("Treasury reports moved to Proposal. Probability is now 60%.")).toBeVisible();
  expect((await cardNames(page, "proposal"))[0]).toBe("Treasury reports");
  await expect(card(page, "Treasury reports")).toContainText("60%");

  await page.reload();
  expect((await cardNames(page, "proposal"))[0]).toBe("Treasury reports");
  await page.goto("/deals");
  const row = page.getByRole("row", { name: "Treasury reports" });
  await expect(row).toContainText("Proposal");
  await expect(row).toContainText("60%");
});

test("dragging within a column, to the top and to the bottom, survives a reload", async ({ page }) => {
  // Tall enough that the whole column is on screen: the mouse can't drag to a point outside the window.
  await page.setViewportSize({ width: 1536, height: 1600 });
  await page.goto("/pipeline");
  const start = await cardNames(page, "qualified");
  const last = start[start.length - 1];

  await drag(page, card(page, last), columnCards(page, "qualified").first(), { offsetY: 5 });
  await drop(page);
  await expect.poll(() => cardNames(page, "qualified")).toEqual([last, ...start.slice(0, -1)]);

  const top = (await cardNames(page, "qualified"))[0];
  // Aim near the top of the last card, not its bottom edge: picking up a card swaps it for the shorter 72px slot,
  // so the cards below move up (41px for a late card). A point near the bottom then lands below the column.
  await drag(page, card(page, top), columnCards(page, "qualified").last());
  await drop(page);
  await expect.poll(async () => (await cardNames(page, "qualified")).at(-1)).toBe(top);

  const order = await cardNames(page, "qualified");
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect.poll(() => cardNames(page, "qualified")).toEqual(order);
  const server = (await api<{ name: string; stage: string; position: number }[]>(page, "/api/deals"))
    .filter((d) => d.stage === "qualified")
    .sort((a, b) => a.position - b.position)
    .map((d) => d.name);
  expect(server).toEqual(order);
});

test("a card can be picked up again while the drop animation still runs", async ({ page }) => {
  await page.goto("/pipeline");
  // Run animations 20 times slower, so the floating card is surely still gliding back when the card is grabbed.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Animation.enable");
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.05 });

  // Drop a card on its own place: the floating card glides back over it, and nothing is saved.
  const name = (await cardNames(page, "qualified"))[0];
  await drag(page, card(page, name), card(page, name));
  await drop(page);
  await expect(page.getByTestId("drop-slot")).toBeHidden();
  await expect(page.getByTestId("drag-card")).toBeVisible(); // still gliding

  const box = (await card(page, name).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 8, box.y + 28, { steps: 2 });
  await expect(page.getByTestId("drop-slot")).toBeVisible(); // picked up
  await page.keyboard.press("Escape");
  await drop(page);
  await expect(page.getByTestId("drop-slot")).toBeHidden();
});

test("adding a deal in a column starts it at that stage", async ({ page }) => {
  await page.goto("/pipeline");
  await page.getByRole("button", { name: "Add deal to Negotiation" }).click();
  await expect(drawer(page).getByLabel("Stage", { exact: true })).toHaveValue("negotiation");
  await expect(drawer(page).getByLabel("Probability (%)")).toHaveValue("80");
  await drawer(page).getByLabel("Deal name").fill("Column add check");
  await drawer(page).getByLabel("Value (USD)").fill("1500");
  await drawer(page).getByRole("button", { name: "Add deal" }).click();
  await expect.poll(async () => (await cardNames(page, "negotiation"))[0]).toBe("Column add check");
});

test("late cards stand out", async ({ page }) => {
  await page.goto("/pipeline");
  const late = page.locator('[data-testid="deal-card"][data-late]');
  await expect(late).not.toHaveCount(0);
  await expect(late.first()).toContainText("Late");
  await expect(late.first()).toContainText(/Was due/);
  await expect(page.getByTestId("board-summary")).toContainText(/\d+ late/);
});

test("keyboard: Space picks up, arrows move, Space drops", async ({ page }) => {
  await page.goto("/pipeline");
  await card(page, "Claims workflow").focus();
  await page.keyboard.press("Space");
  await expect(page.getByTestId("drag-card")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(column(page, "won").getByTestId("drop-slot")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.getByText("Claims workflow moved to Won. Probability is now 100%.")).toBeVisible();
  const deal = (await api<{ name: string; stage: string; probability: number }[]>(page, "/api/deals")).find(
    (d) => d.name === "Claims workflow",
  )!;
  expect([deal.stage, deal.probability]).toEqual(["won", 100]);

  // Escape puts it back.
  await card(page, "Line monitoring").focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("drag-card")).toBeHidden();
  await expect(column(page, "qualified").getByText("Line monitoring")).toBeVisible();
});

test("a failed save rolls the board back and says so", async ({ page, allowErrors }) => {
  allowErrors.push(/status of 500/);
  await page.goto("/pipeline");
  await page.route("**/api/deals/*/move", (r) =>
    r.fulfill({ status: 500, contentType: "application/json", body: '{"detail":"Server error"}' }),
  );
  const before = await page.getByTestId("open-expected").textContent();
  const newBefore = await cardNames(page, "new");

  await drag(page, card(page, newBefore[0]), columnCards(page, "qualified").first());
  await drop(page);
  await expect(page.getByText(/Couldn't move the deal, so it's back where it was/)).toBeVisible();
  await expect(page.getByTestId("open-expected")).toHaveText(before!);
  expect(await cardNames(page, "new")).toEqual(newBefore);
});

test("letting go of a card outside the board puts it back", async ({ page }) => {
  await page.goto("/pipeline");
  const name = (await cardNames(page, "new"))[0];
  const newBefore = await cardNames(page, "new");
  const deal = (await api<DealRow[]>(page, "/api/deals")).find((d) => d.name === name)!;

  // Over another column first, so the card has moved there mid-drag, then up onto the summary panel.
  await drag(page, card(page, name), columnCards(page, "qualified").first());
  const summary = (await page.getByTestId("open-expected").boundingBox())!;
  await page.mouse.move(summary.x + 5, summary.y + 5, { steps: 10 });
  await drop(page);

  expect(await cardNames(page, "new")).toEqual(newBefore);
  await expect(page.getByText(/moved to/)).toHaveCount(0);
  const after = (await api<DealRow[]>(page, "/api/deals")).find((d) => d.id === deal.id)!;
  expect(after.stage).toBe("new");
  expect(after.probability).toBe(deal.probability);
});
