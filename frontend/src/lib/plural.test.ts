import { plural } from "./plural";

test("one is singular, everything else plural", () => {
  expect(plural(1, "deal")).toBe("1 deal");
  expect(plural(0, "deal")).toBe("0 deals");
  expect(plural(3, "deal")).toBe("3 deals");
});

test("an irregular plural can be given", () => {
  expect(plural(1, "activity", "activities")).toBe("1 activity");
  expect(plural(2, "activity", "activities")).toBe("2 activities");
});
