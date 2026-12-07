import { Pencil, Trash2 } from "lucide-react";
import type { SyntheticEvent } from "react";
import { IconButton } from "./Button";

/** Clicks and key presses on these buttons must not reach the row, or they would open the record too. */
const keepFromRow = (e: SyntheticEvent) => e.stopPropagation();

/** Edit and Delete for a table row. */
export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex justify-end gap-0.5">
      <IconButton
        aria-label={`Edit ${name}`}
        onKeyDown={keepFromRow}
        onClick={(e) => {
          keepFromRow(e);
          onEdit();
        }}
      >
        <Pencil size={15} />
      </IconButton>
      <IconButton
        aria-label={`Delete ${name}`}
        className="hover:text-raspberry-ink"
        onKeyDown={keepFromRow}
        onClick={(e) => {
          keepFromRow(e);
          onDelete();
        }}
      >
        <Trash2 size={15} />
      </IconButton>
    </div>
  );
}
