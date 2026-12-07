import { CLOSED_STAGES, OPEN_STAGES, STAGES, chartColors, stageInfo } from "./stages";

test("stages are in pipeline order with their labels", () => {
  expect(STAGES.map((s) => s.label)).toEqual(["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]);
  expect(OPEN_STAGES).toEqual(["new", "qualified", "proposal", "negotiation"]);
  expect(CLOSED_STAGES).toEqual(["won", "lost"]);
});

test("each stage maps to its brand colour (concern 3)", () => {
  expect(STAGES.map((s) => s.color)).toEqual([
    "var(--color-sea-green)",
    "var(--color-marigold)",
    "var(--color-coral)",
    "var(--color-cerulean)",
    "var(--color-midnight)",
    "var(--color-slate)",
  ]);
  expect(stageInfo("won").dot).toBe("bg-midnight");
  expect(stageInfo("lost").dot).toBe("bg-slate");
  expect(chartColors.stage.won).toBe("var(--color-midnight)");
});

test("chart series follow the brand order", () => {
  expect(chartColors.series.slice(0, 3)).toEqual([
    "var(--color-sea-green)",
    "var(--color-marigold)",
    "var(--color-coral)",
  ]);
});
