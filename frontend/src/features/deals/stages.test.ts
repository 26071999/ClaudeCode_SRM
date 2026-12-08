import { CLOSED_STAGES, OPEN_STAGES, STAGES, chartColors, stageInfo } from "./stages";

test("stages are in pipeline order with their labels", () => {
  expect(STAGES.map((s) => s.label)).toEqual(["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]);
  expect(OPEN_STAGES).toEqual(["new", "qualified", "proposal", "negotiation"]);
  expect(CLOSED_STAGES).toEqual(["won", "lost"]);
});

test("each stage maps to its colour; Won and Lost have their own tokens so they show in dark mode (concern 3)", () => {
  expect(STAGES.map((s) => s.color)).toEqual([
    "var(--color-sea-green)",
    "var(--color-marigold)",
    "var(--color-coral)",
    "var(--color-cerulean)",
    "var(--color-stage-won)",
    "var(--color-stage-lost)",
  ]);
  expect(stageInfo("won").dot).toBe("bg-stage-won");
  expect(stageInfo("lost").dot).toBe("bg-stage-lost");
  expect(chartColors.stage.won).toBe("var(--color-stage-won)");
});

test("chart series follow the brand order", () => {
  expect(chartColors.series.slice(0, 3)).toEqual([
    "var(--color-sea-green)",
    "var(--color-marigold)",
    "var(--color-coral)",
  ]);
});
