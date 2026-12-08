import { Link } from "react-router";
import { toast } from "sonner";
import { Checkbox } from "../../components/ui/Checkbox";
import { Panel, PanelHeader } from "../../components/ui/Panel";
import { LateTag } from "../../components/ui/Pill";
import { useSetActivityDone } from "../activities/hooks";
import { FollowUpTag } from "../activities/FollowUpTag";
import type { Dashboard } from "./hooks";

/** Every open follow-up, overdue first (R6.6). "Mark done" has an Undo. */
export function FollowUps({ items, overdue }: { items: Dashboard["follow_ups"]; overdue: number }) {
  const setDone = useSetActivityDone();

  const markDone = (id: number, description: string) =>
    setDone.mutate(
      { id, done: true },
      {
        onSuccess: () =>
          toast.success(`Marked done: ${description}`, {
            action: { label: "Undo", onClick: () => setDone.mutate({ id, done: false }) },
          }),
        onError: (err) => toast.error(err instanceof Error ? err.message : "Couldn't mark it done"),
      },
    );

  return (
    <Panel id="followups" className="scroll-mt-6">
      <PanelHeader title="Follow-ups" action={overdue > 0 ? <LateTag>{overdue} overdue</LateTag> : undefined} />
      {items.length === 0 ? (
        <p className="py-6 text-ink-muted">No open follow-ups. Add one when you log an activity.</p>
      ) : (
        <ul className="flex max-h-[420px] flex-col overflow-y-auto pr-1" aria-label="Open follow-ups">
          {items.map((f) => (
            <li
              key={f.id}
              className="flex items-start gap-3 py-[11px] [&+&]:shadow-[0_-1px_0_var(--color-page)]"
              data-testid="follow-up"
            >
              <span className="pt-0.5">
                <Checkbox
                  checked={false}
                  label={`Mark done: ${f.description}`}
                  onChange={() => markDone(f.id, f.description)}
                />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{f.description}</div>
                <div className="text-xs leading-[18px] text-sea-green-ink">
                  {f.contact_id && (
                    <Link to={`/contacts/${f.contact_id}`} className="hover:underline">
                      {f.contact_name}
                    </Link>
                  )}
                  {f.contact_id && f.deal_id && <span className="text-ink-muted"> · </span>}
                  {f.deal_id && (
                    <Link to={`/deals/${f.deal_id}`} className="hover:underline">
                      {f.deal_name}
                    </Link>
                  )}
                </div>
              </div>
              <FollowUpTag
                date={f.follow_up_date}
                overdue={f.overdue}
                daysOverdue={f.days_overdue}
                dueSoon={f.due_soon}
              />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
