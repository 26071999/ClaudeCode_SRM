import {
  dateLong,
  dateShort,
  dateTimeShort,
  daysBetween,
  money,
  moneyShort,
  monthLabel,
  parseDate,
  parseDateTime,
  percent,
  toISODate,
  toISODateTime,
  todayISO,
  wasDue,
} from "./format";

test("money shows dollars with separators (concern 4)", () => {
  expect(money(48200)).toBe("$48,200");
  expect(money(0)).toBe("$0");
  expect(money(1234567.5)).toBe("$1,234,567.50");
  expect(money(0.1 + 0.2)).toBe("$0.30");
  expect(money(-500)).toBe("-$500");
});

test("money short form for charts", () => {
  expect(moneyShort(48200)).toBe("$48.2k");
  expect(moneyShort(48000)).toBe("$48k");
  expect(moneyShort(612400)).toBe("$612k");
  expect(moneyShort(950)).toBe("$950");
  expect(moneyShort(1_250_000)).toBe("$1.3M");
  expect(moneyShort(0)).toBe("$0");
});

test("calendar dates are read in local time (concern 10)", () => {
  const d = parseDate("2026-12-03");
  expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 11, 3, 0]);
  expect(toISODate(d)).toBe("2026-12-03");
  expect(dateShort("2026-12-03")).toBe("Dec 3");
  expect(dateLong("2027-01-20")).toBe("Jan 20, 2027");
});

test("date-times are read in local time", () => {
  const d = parseDateTime("2026-12-02T16:40:00");
  expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([2, 16, 40]);
  expect(dateTimeShort("2026-12-02T16:40:00")).toBe("Dec 2, 4:40 PM");
  expect(dateTimeShort("2026-12-02T00:05:00")).toBe("Dec 2, 12:05 AM");
  expect(toISODateTime(new Date(2026, 0, 5, 9, 7))).toBe("2026-01-05T09:07");
});

test("was due wording and day counts", () => {
  expect(wasDue("2026-11-27")).toBe("Was due Nov 27");
  expect(daysBetween("2026-11-26", "2026-12-03")).toBe(7);
  expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2); // across a daylight-saving change
});

test("negative short money, percents, month names and today's date", () => {
  expect(moneyShort(-48200)).toBe("-$48.2k");
  expect(percent(59.6)).toBe("60%");
  expect(monthLabel(0)).toBe("Jan");
  expect(todayISO(new Date(2026, 11, 7, 23, 30))).toBe("2026-12-07");
  expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

test("a date-time without a time is midnight", () => {
  const d = parseDateTime("2026-12-02");
  expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([2, 0, 0]);
});
