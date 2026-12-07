// Money and dates. Dates without a time are calendar dates in local time (concern 10).

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** $48,200, or $48,200.50 when there are cents (concern 4). */
export function money(value: number): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  const isWhole = Math.abs(abs - Math.round(abs)) < 0.005;
  return `${sign}$${isWhole ? whole.format(Math.round(abs)) : cents.format(abs)}`;
}

/** Short form for charts: $950, $48.2k, $612k, $1.2M. */
export function moneyShort(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  const trim = (n: number, digits: number) => n.toFixed(digits).replace(/\.0$/, "");
  if (abs >= 1_000_000) return `${sign}$${trim(abs / 1_000_000, 1)}M`;
  if (abs >= 100_000) return `${sign}$${Math.round(abs / 1000)}k`;
  if (abs >= 1000) return `${sign}$${trim(abs / 1000, 1)}k`;
  return `${sign}$${Math.round(abs)}`;
}

/** Parse "2026-12-03" as a local calendar date (new Date("2026-12-03") would be UTC midnight). */
export function parseDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Parse "2026-12-03T16:40:00" (no zone) as local time. */
export function parseDateTime(iso: string): Date {
  const [datePart, timePart = "00:00:00"] = iso.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm, ss] = timePart.split(":").map((p) => Number.parseFloat(p));
  return new Date(y, m - 1, d, hh || 0, mm || 0, Math.floor(ss || 0));
}

export function toISODate(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/** "2026-12-03T16:40" in local time, for datetime-local inputs and the API. */
export function toISODateTime(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${toISODate(date)}T${p(date.getHours())}:${p(date.getMinutes())}`;
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

/** "Dec 3" */
export function dateShort(iso: string): string {
  const d = parseDate(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Dec 3, 2026" */
export function dateLong(iso: string): string {
  const d = parseDate(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

/** "Dec 2, 4:40 PM" */
export function dateTimeShort(iso: string): string {
  const d = parseDateTime(iso);
  const hours = d.getHours() % 12 || 12;
  const ampm = d.getHours() < 12 ? "AM" : "PM";
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${hours}:${String(d.getMinutes()).padStart(2, "0")} ${ampm}`;
}

export function wasDue(iso: string): string {
  return `Was due ${dateShort(iso)}`;
}

/** Whole days from `fromIso` to `toIso` (both calendar dates). */
export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((parseDate(toIso).getTime() - parseDate(fromIso).getTime()) / 86_400_000);
}

export function percent(value: number): string {
  return `${Math.round(value)}%`;
}

export function monthLabel(index: number): string {
  return MONTHS[index];
}
