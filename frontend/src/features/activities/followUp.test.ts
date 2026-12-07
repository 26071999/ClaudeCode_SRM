import { followUpState, overdueText } from "./followUp";

test("overdue and due-soon tags", () => {
  expect(followUpState("2026-12-01", "2026-12-07")).toEqual({ overdue: true, daysOverdue: 6, dueSoon: false });
  expect(followUpState("2026-12-07", "2026-12-07")).toEqual({ overdue: false, daysOverdue: 0, dueSoon: true });
  expect(followUpState("2026-12-14", "2026-12-07").dueSoon).toBe(true);
  expect(followUpState("2026-12-15", "2026-12-07").dueSoon).toBe(false);
  expect(overdueText(1)).toBe("1 day overdue");
  expect(overdueText(7)).toBe("7 days overdue");
});
