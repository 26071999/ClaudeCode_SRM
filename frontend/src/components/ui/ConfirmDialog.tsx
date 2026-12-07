import { AlertDialog } from "radix-ui";
import { useState, type ReactNode } from "react";
import { Button } from "./Button";

/** A centred "are you sure" box. `description` says what happens to linked records (R2.9). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  onConfirm,
  busy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  onConfirm: () => void | Promise<unknown>;
  busy?: boolean;
}) {
  const [running, setRunning] = useState(false);
  const disabled = busy || running;

  async function confirm() {
    setRunning(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch {
      // The caller shows the error; keep the box open so the user can try again.
    } finally {
      setRunning(false);
    }
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-30 animate-fade-in bg-midnight/35" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-31 w-[440px] max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 animate-pop-in rounded-[18px] bg-panel p-6 shadow-drawer outline-none">
          <AlertDialog.Title className="text-lg font-semibold">{title}</AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="mt-2 text-sm text-slate">{description}</div>
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-2.5">
            <AlertDialog.Cancel asChild>
              <Button variant="quiet">Cancel</Button>
            </AlertDialog.Cancel>
            <Button
              variant="danger"
              disabled={disabled}
              onClick={(e) => {
                e.preventDefault();
                void confirm();
              }}
            >
              {running ? "Deleting..." : confirmLabel}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
