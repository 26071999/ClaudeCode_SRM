import { toast } from "sonner";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { plural } from "../../lib/plural";
import { useDeleteOrganization, useOrganizationDeleteImpact } from "./hooks";

export function organizationImpactText(impact: { contacts_kept: number; deals_kept: number }): string {
  const { contacts_kept: c, deals_kept: d } = impact;
  if (c === 0 && d === 0) return "Nothing else is linked to it.";
  const parts = [c && plural(c, "contact"), d && plural(d, "deal")].filter(Boolean).join(" and ");
  return `Its ${parts} will stay, with no organization.`;
}

export function DeleteOrganizationDialog({
  organization,
  onClose,
  onDeleted,
}: {
  organization: { id: number; name: string } | null;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const impact = useOrganizationDeleteImpact(organization?.id ?? null);
  const remove = useDeleteOrganization();
  return (
    <ConfirmDialog
      open={!!organization}
      onOpenChange={(o) => !o && onClose()}
      title={`Delete ${organization?.name ?? ""}?`}
      description={impact.data ? organizationImpactText(impact.data) : "Checking linked records..."}
      confirmLabel="Delete organization"
      busy={!impact.data}
      onConfirm={async () => {
        try {
          await remove.mutateAsync(organization!.id);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Couldn't delete it");
          throw err;
        }
        toast.success(`${organization!.name} deleted`);
        onDeleted?.();
      }}
    />
  );
}
