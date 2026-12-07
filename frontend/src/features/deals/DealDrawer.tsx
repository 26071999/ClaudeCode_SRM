import { toast } from "sonner";
import { Drawer } from "../../components/ui/Drawer";
import { useContacts } from "../contacts/hooks";
import { useOrganizations } from "../organizations/hooks";
import { DealForm } from "./DealForm";
import { type Deal, useCreateDeal, useUpdateDeal } from "./hooks";
import { type Stage, stageLabel } from "./stages";

export function DealDrawer({
  open,
  onOpenChange,
  deal,
  defaultStage,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deal?: Deal;
  defaultStage?: Stage;
  onSaved?: (deal: Deal) => void;
}) {
  const create = useCreateDeal();
  const update = useUpdateDeal();
  const orgs = useOrganizations();
  const contacts = useContacts();
  return (
    <Drawer open={open} onOpenChange={onOpenChange} title={deal ? "Edit deal" : "Add deal"}>
      <DealForm
        key={deal?.id ?? `new-${defaultStage}`}
        initial={deal}
        defaultStage={defaultStage}
        organizations={orgs.data ?? []}
        contacts={contacts.data ?? []}
        onCancel={() => onOpenChange(false)}
        onSubmit={async (body) => {
          const saved = deal ? await update.mutateAsync({ id: deal.id, body }) : await create.mutateAsync(body);
          if (!deal) toast.success(`${saved.name} added to ${stageLabel(saved.stage)}`);
          else if (saved.stage !== deal.stage)
            toast.success(
              `${saved.name} moved to ${stageLabel(saved.stage)}. Probability is now ${saved.probability}%.`,
            );
          else toast.success("Changes saved");
          onOpenChange(false);
          onSaved?.(saved);
        }}
      />
    </Drawer>
  );
}
