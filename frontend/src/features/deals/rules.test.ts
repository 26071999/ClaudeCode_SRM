import cases from "../../../../shared/rule-cases.json";
import { defaultProbability, expectedCents, expectedRevenue, isLate } from "./rules";
import type { Stage } from "./stages";

test.each(cases.late)("isLate %o", (c) => {
  expect(isLate(c.stage as Stage, c.close_date, cases.today)).toBe(c.late);
});

test.each(cases.expected)("expected revenue %o", (c) => {
  expect(expectedCents(c.value_cents, c.probability)).toBe(c.expected_cents);
});

test("expected revenue in dollars", () => {
  expect(expectedRevenue(48200, 60)).toBe(28920);
  expect(expectedRevenue(0.1 + 0.2, 50)).toBe(0.15);
});

test("default probabilities", () => {
  expect((["new", "qualified", "proposal", "negotiation", "won", "lost"] as Stage[]).map(defaultProbability)).toEqual([
    20, 40, 60, 80, 100, 0,
  ]);
});
