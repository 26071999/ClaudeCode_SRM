import { Pencil, Trash2 } from "lucide-react";
import { IconButton } from "./Button";

/** Edit and Delete for a table row. Clicks don't reach the row, so they don't open the record. */
export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex justify-end gap-0.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <IconButton aria-label={`Edit ${name}`} onClick={onEdit}>
        <Pencil size={15} />
      </IconButton>
      <IconButton aria-label={`Delete ${name}`} onClick={onDelete} className="hover:text-raspberry-ink">
        <Trash2 size={15} />
      </IconButton>
    </div>
  );
}
