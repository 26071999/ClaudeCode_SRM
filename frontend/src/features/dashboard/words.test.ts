import { greeting, lateTagline, longDate } from "./words";

test("tagline and greeting wording", () => {
  expect(lateTagline(0)).toBe("Every open deal is on schedule.");
  expect(lateTagline(1)).toBe("One deal is past its close date.");
  expect(lateTagline(4)).toBe("Four deals are past their close date.");
  expect(lateTagline(12)).toBe("12 deals are past their close date.");
  expect(greeting(new Date(2026, 11, 7, 9))).toBe("Good morning");
  expect(greeting(new Date(2026, 11, 7, 14))).toBe("Good afternoon");
  expect(longDate(new Date(2026, 11, 7))).toBe("Monday, December 7");
});
