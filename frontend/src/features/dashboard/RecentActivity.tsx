import { Link } from "react-router";
import { Panel, PanelHeader } from "../../components/ui/Panel";
import { dateTimeShort } from "../../lib/format";
import { ActivityIcon } from "../activities/ActivityIcon";
import type { Dashboard } from "./hooks";

/** The 10 latest activities and stage changes, each linked to its record (R6.7). */
export function RecentActivity({ items }: { items: Dashboard["recent"] }) {
  return (
    <Panel>
      <PanelHeader title="Recent activity" />
      {items.length === 0 ? (
        <p className="py-6 text-ink-muted">Nothing has happened yet.</p>
      ) : (
        <ul className="flex flex-col" aria-label="Recent activity">
          {items.map((r) => (
            <li
              key={`${r.kind}-${r.id}`}
              className="flex items-start gap-3 py-2.5 [&+&]:shadow-[0_-1px_0_var(--color-page)]"
              data-testid="recent-item"
            >
              <ActivityIcon type={r.type} />
              <div className="min-w-0 flex-1">
                <div className="truncate">{r.description}</div>
                <div className="text-xs leading-[18px] text-sea-green-ink">
                  {r.contact_id && (
                    <Link to={`/contacts/${r.contact_id}`} className="hover:underline">
                      {r.contact_name}
                    </Link>
                  )}
                  {r.contact_id && r.deal_id && <span className="text-ink-muted"> · </span>}
                  {r.deal_id && (
                    <Link to={`/deals/${r.deal_id}`} className="hover:underline">
                      {r.deal_name}
                    </Link>
                  )}
                </div>
              </div>
              <span className="text-xs whitespace-nowrap text-ink-muted">{dateTimeShort(r.occurred_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
