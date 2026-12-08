import { LateTag, SoonTag } from "../../components/ui/Pill";
import { dateShort } from "../../lib/format";
import { overdueText } from "./followUp";

export function FollowUpTag({
  date,
  overdue,
  daysOverdue,
  dueSoon,
}: {
  date: string;
  overdue: boolean;
  daysOverdue: number;
  dueSoon: boolean;
}) {
  if (overdue) return <LateTag>{overdueText(daysOverdue)}</LateTag>;
  if (dueSoon) return <SoonTag>Due {dateShort(date)}</SoonTag>;
  return <span className="text-xs text-ink-muted">Due {dateShort(date)}</span>;
}
