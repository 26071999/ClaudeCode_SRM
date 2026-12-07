import { useMemo } from "react";
import { toast } from "sonner";
import { Drawer } from "../../components/ui/Drawer";
import { type Organization, useOrganizations, useSaveOrganization } from "./hooks";
import { OrganizationForm } from "./OrganizationForm";

export function OrganizationDrawer({
  open,
  onOpenChange,
  organization,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organization?: Organization;
  onSaved?: (org: Organization) => void;
}) {
  const save = useSaveOrganization();
  const orgs = useOrganizations();
  const industries = useMemo(
    () => [...new Set((orgs.data ?? []).map((o) => o.industry?.trim()).filter((i): i is string => !!i))].sort(),
    [orgs.data],
  );
  return (
    <Drawer open={open} onOpenChange={onOpenChange} title={organization ? "Edit organization" : "Add organization"}>
      <OrganizationForm
        key={organization?.id ?? "new"}
        initial={organization}
        industries={industries}
        onCancel={() => onOpenChange(false)}
        onSubmit={async (body) => {
          const saved = await save.mutateAsync({ id: organization?.id, body });
          toast.success(organization ? "Changes saved" : `${saved.name} added`);
          onOpenChange(false);
          onSaved?.(saved);
        }}
      />
    </Drawer>
  );
}
