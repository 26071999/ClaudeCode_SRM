import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { IconButton } from "../../components/ui/Button";
import { Checkbox } from "../../components/ui/Checkbox";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { cn } from "../../lib/cn";
import { dateTimeShort, todayISO } from "../../lib/format";
import { ActivityDrawer } from "./ActivityDrawer";
import { ActivityIcon } from "./ActivityIcon";
import { FollowUpTag } from "./FollowUpTag";
import { followUpState } from "./followUp";
import { type Activity, type TimelineItem, useDeleteActivity, useSetActivityDone } from "./hooks";

/** Activities and stage events, newest first (R4.4). `page` says which record we're on, to show the other link. */
export function Timeline({ items, page }: { items: TimelineItem[]; page: "contact" | "deal" }) {
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deleting, setDeleting] = useState<TimelineItem | null>(null);
  const setDone = useSetActivityDone();
  const remove = useDeleteActivity();
  const today = todayISO();

  if (items.length === 0)
    return <p className="py-4 text-ink-muted">Nothing logged yet. Log a call, email or note to start the timeline.</p>;

  return (
    <>
      <ol className="flex flex-col" aria-label="Timeline">
        {items.map((item) => {
          const fu = item.follow_up_date ? followUpState(item.follow_up_date, today) : null;
          const isActivity = item.kind === "activity";
          return (
            <li
              key={`${item.kind}-${item.id}`}
              className="group flex items-start gap-3 py-3 [&+&]:shadow-[0_-1px_0_var(--color-page)]"
            >
              <ActivityIcon type={item.type} />
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "font-medium",
                    isActivity && item.done && item.follow_up_date && "text-ink-muted line-through",
                  )}
                >
                  {item.description}
                </p>
                <p className="text-xs leading-[18px] text-ink-muted">
                  <Related item={item} page={page} />
                  {dateTimeShort(item.occurred_at)}
                </p>
                {isActivity && item.follow_up_date && fu && (
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <Checkbox
                      checked={item.done}
                      label={`Done: ${item.description}`}
                      onChange={(done) =>
                        setDone.mutate(
                          { id: item.id, done },
                          {
                            onSuccess: () => toast.success(done ? "Follow-up marked done" : "Follow-up open again"),
                            onError: (err) =>
                              toast.error(err instanceof Error ? err.message : "Couldn't save the follow-up"),
                          },
                        )
                      }
                    />
                    <span className="text-xs font-semibold">Follow-up</span>
                    {!item.done && <FollowUpTag date={item.follow_up_date} {...fu} />}
                    {item.done && <span className="text-xs text-ink-muted">Done</span>}
                  </div>
                )}
              </div>
              {isActivity && (
                <div className="flex gap-0.5 opacity-60 transition group-hover:opacity-100 focus-within:opacity-100">
                  <IconButton
                    aria-label={`Edit activity: ${item.description}`}
                    onClick={() => setEditing(toActivity(item))}
                  >
                    <Pencil size={14} />
                  </IconButton>
                  <IconButton
                    aria-label={`Delete activity: ${item.description}`}
                    onClick={() => setDeleting(item)}
                    className="hover:text-raspberry-ink"
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <ActivityDrawer open={!!editing} activity={editing ?? undefined} onOpenChange={(o) => !o && setEditing(null)} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this activity?"
        description={
          deleting?.contact_id && deleting?.deal_id
            ? "It will be removed from both the contact's and the deal's timeline."
            : "It will be removed from the timeline."
        }
        confirmLabel="Delete activity"
        onConfirm={async () => {
          try {
            await remove.mutateAsync(deleting!.id);
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Couldn't delete it");
            throw err; // keeps the box open so the user can try again
          }
          toast.success("Activity deleted");
        }}
      />
    </>
  );
}

function Related({ item, page }: { item: TimelineItem; page: "contact" | "deal" }) {
  const link = (to: string, text: string) => (
    <Link to={to} className="font-medium text-sea-green-ink hover:underline">
      {text}
    </Link>
  );
  if (page === "deal" && item.contact_id && item.contact_name)
    return <>with {link(`/contacts/${item.contact_id}`, item.contact_name)} · </>;
  if (page === "contact" && item.deal_id && item.deal_name)
    return <>on {link(`/deals/${item.deal_id}`, item.deal_name)} · </>;
  return null;
}

function toActivity(item: TimelineItem): Activity {
  return {
    id: item.id,
    type: item.type as Activity["type"],
    contact_id: item.contact_id,
    contact_name: item.contact_name,
    deal_id: item.deal_id,
    deal_name: item.deal_name,
    description: item.description,
    occurred_at: item.occurred_at,
    follow_up_date: item.follow_up_date ?? null,
    done: item.done ?? false,
    created_at: item.occurred_at,
    updated_at: item.occurred_at,
  };
}
