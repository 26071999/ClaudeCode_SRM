import { toast } from "sonner";
import { Drawer } from "../../components/ui/Drawer";
import { useContacts } from "../contacts/hooks";
import { useDeals } from "../deals/hooks";
import { ActivityForm } from "./ActivityForm";
import { type Activity, useSaveActivity } from "./hooks";

export function ActivityDrawer({
  open,
  onOpenChange,
  activity,
  contactId,
  dealId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activity?: Activity;
  contactId?: number;
  dealId?: number;
}) {
  const save = useSaveActivity();
  const contacts = useContacts();
  const deals = useDeals();
  return (
    <Drawer open={open} onOpenChange={onOpenChange} title={activity ? "Edit activity" : "Log activity"}>
      <ActivityForm
        key={activity?.id ?? `new-${contactId}-${dealId}-${open}`}
        initial={activity}
        contactId={contactId}
        dealId={dealId}
        contacts={contacts.data ?? []}
        deals={deals.data ?? []}
        onCancel={() => onOpenChange(false)}
        onSubmit={async (body) => {
          await save.mutateAsync({ id: activity?.id, body });
          toast.success(
            activity ? "Changes saved" : body.follow_up_date ? "Activity logged with a follow-up" : "Activity logged",
          );
          onOpenChange(false);
        }}
      />
    </Drawer>
  );
}
