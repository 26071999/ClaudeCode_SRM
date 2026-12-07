import { toast } from "sonner";
import { Drawer } from "../../components/ui/Drawer";
import { useOrganizations } from "../organizations/hooks";
import { ContactForm } from "./ContactForm";
import { type Contact, useSaveContact } from "./hooks";

export function ContactDrawer({
  open,
  onOpenChange,
  contact,
  defaultOrganizationId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact?: Contact;
  defaultOrganizationId?: number;
}) {
  const save = useSaveContact();
  const orgs = useOrganizations();
  return (
    <Drawer open={open} onOpenChange={onOpenChange} title={contact ? "Edit contact" : "Add contact"}>
      <ContactForm
        key={contact?.id ?? `new-${defaultOrganizationId}`}
        initial={contact}
        organizations={orgs.data ?? []}
        defaultOrganizationId={defaultOrganizationId}
        onCancel={() => onOpenChange(false)}
        onSubmit={async (body) => {
          const saved = await save.mutateAsync({ id: contact?.id, body });
          toast.success(contact ? "Changes saved" : `${saved.name} added`);
          onOpenChange(false);
        }}
      />
    </Drawer>
  );
}
