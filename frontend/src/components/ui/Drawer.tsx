import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import type { ReactNode } from "react";

/** On open, focus goes to the field marked `data-autofocus` (else Radix picks the first focusable element). */
function focusMarkedField(event: Event) {
  const field = (event.currentTarget as HTMLElement).querySelector<HTMLElement>("[data-autofocus]");
  if (!field) return;
  event.preventDefault();
  field.focus();
}

/** A 480px form panel that slides in from the right (Radix Dialog underneath). */
export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-20 animate-fade-in bg-midnight/35" />
        <Dialog.Content
          onOpenAutoFocus={focusMarkedField}
          className="fixed top-0 right-0 bottom-0 z-21 flex w-[480px] max-w-full animate-drawer-in flex-col gap-4 overflow-y-auto rounded-l-[20px] bg-panel p-7 shadow-drawer outline-none"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-xl font-semibold">{title}</Dialog.Title>
              <Dialog.Description className={description ? "text-xs text-slate" : "sr-only"}>
                {description ?? title}
              </Dialog.Description>
            </div>
            <Dialog.Close
              className="grid size-8 place-items-center rounded-lg text-slate hover:bg-page hover:text-midnight"
              aria-label="Close"
            >
              <X size={18} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
