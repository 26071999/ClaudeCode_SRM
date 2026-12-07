import { toast } from "sonner";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { plural } from "../../lib/plural";
import { useDealDeleteImpact, useDeleteDeal } from "./hooks";

export function dealImpactText(i: {
  stage_events_deleted: number;
  activities_deleted: number;
  activities_kept: number;
}): string {
  const gone: string[] = [];
  if (i.activities_deleted)
    gone.push(`${plural(i.activities_deleted, "activity", "activities")} linked only to this deal`);
  if (i.stage_events_deleted) gone.push(`its ${plural(i.stage_events_deleted, "stage change")}`);
  const parts: string[] = [];
  if (gone.length) parts.push(`${gone.join(" and ").replace(/^./, (c) => c.toUpperCase())} will be deleted.`);
  if (i.activities_kept)
    parts.push(
      `${plural(i.activities_kept, "activity", "activities")} also linked to a contact will stay on that contact.`,
    );
  return parts.length ? parts.join(" ") : "Nothing else is linked to this deal.";
}

export function DeleteDealDialog({
  deal,
  onClose,
  onDeleted,
}: {
  deal: { id: number; name: string } | null;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const impact = useDealDeleteImpact(deal?.id ?? null);
  const remove = useDeleteDeal();
  return (
    <ConfirmDialog
      open={!!deal}
      onOpenChange={(o) => !o && onClose()}
      title={`Delete ${deal?.name ?? ""}?`}
      description={impact.data ? dealImpactText(impact.data) : "Checking linked records..."}
      confirmLabel="Delete deal"
      busy={!impact.data}
      onConfirm={async () => {
        try {
          await remove.mutateAsync(deal!.id);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Couldn't delete it");
          throw err;
        }
        toast.success(`${deal!.name} deleted`);
        onDeleted?.();
      }}
    />
  );
}
