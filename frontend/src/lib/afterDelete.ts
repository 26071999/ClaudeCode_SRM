import type { QueryClient, QueryKey } from "@tanstack/react-query";

/**
 * Cache work after a record is deleted. Everything is refreshed except the record's own queries
 * (its detail and delete-impact): the record page may still be open and watching them, and
 * refetching them would ask the server for a record that no longer exists (a 404).
 * They are removed only if nothing is watching them; otherwise they expire once the page closes.
 */
export async function afterDelete(qc: QueryClient, recordKey: QueryKey) {
  const ownedByRecord = (key: QueryKey) => recordKey.every((part, i) => key[i] === part);
  await qc.invalidateQueries({ predicate: (q) => !ownedByRecord(q.queryKey) });
  qc.removeQueries({ queryKey: recordKey, type: "inactive" });
}
