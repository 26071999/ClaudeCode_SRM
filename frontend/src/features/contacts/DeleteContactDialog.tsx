import { toast } from "sonner";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { plural } from "../../lib/plural";
import { useContactDeleteImpact, useDeleteContact } from "./hooks";

export function contactImpactText(i: {
  deals_kept: number;
  activities_deleted: number;
  activities_kept: number;
}): string {
  const parts: string[] = [];
  if (i.deals_kept) parts.push(`Its ${plural(i.deals_kept, "deal")} will stay, with no main contact.`);
  if (i.activities_deleted)
    parts.push(
      `${plural(i.activities_deleted, "activity", "activities")} linked only to this contact will be deleted.`,
    );
  if (i.activities_kept)
    parts.push(`${plural(i.activities_kept, "activity", "activities")} also linked to a deal will stay on that deal.`);
  return parts.length ? parts.join(" ") : "Nothing else is linked to this contact.";
}

export function DeleteContactDialog({
  contact,
  onClose,
  onDeleted,
}: {
  contact: { id: number; name: string } | null;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const impact = useContactDeleteImpact(contact?.id ?? null);
  const remove = useDeleteContact();
  return (
    <ConfirmDialog
      open={!!contact}
      onOpenChange={(o) => !o && onClose()}
      title={`Delete ${contact?.name ?? ""}?`}
      description={impact.data ? contactImpactText(impact.data) : "Checking linked records..."}
      confirmLabel="Delete contact"
      busy={!impact.data}
      onConfirm={async () => {
        try {
          await remove.mutateAsync(contact!.id);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Couldn't delete it");
          throw err;
        }
        toast.success(`${contact!.name} deleted`);
        onDeleted?.();
      }}
    />
  );
}
