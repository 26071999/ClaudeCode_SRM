import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";
import { ApiError } from "./api";

/** Puts server 422 messages on the matching fields; anything else becomes a toast. */
export function showServerErrors<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>, fields: string[]) {
  if (err instanceof ApiError && err.status === 422) {
    let placed = false;
    for (const [field, message] of Object.entries(err.fieldErrors)) {
      if (fields.includes(field)) {
        setError(field as Path<T>, { type: "server", message });
        placed = true;
      }
    }
    if (placed) return;
  }
  toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.");
}

export const blankToNull = (v: string) => (v.trim() === "" ? null : v.trim());
export const idOrNull = (v: string) => (v === "" ? null : Number(v));
