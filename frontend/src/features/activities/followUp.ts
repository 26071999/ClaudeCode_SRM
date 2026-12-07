import { daysBetween } from "../../lib/format";

export const DUE_SOON_DAYS = 7;

/** Overdue: before today. Due soon: today to 7 days out (concern 13). Same rule as the dashboard. */
export function followUpState(followUp: string, today: string) {
  const days = daysBetween(today, followUp);
  return { overdue: days < 0, daysOverdue: Math.max(0, -days), dueSoon: days >= 0 && days <= DUE_SOON_DAYS };
}

export function overdueText(days: number): string {
  return days === 1 ? "1 day overdue" : `${days} days overdue`;
}
