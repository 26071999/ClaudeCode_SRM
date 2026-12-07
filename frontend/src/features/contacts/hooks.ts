import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { afterDelete } from "../../lib/afterDelete";
import { client, type Schemas, unwrap } from "../../lib/api";

export type Contact = Schemas["ContactOut"];
export type ContactDetail = Schemas["ContactDetail"];
export type ContactInput = Schemas["ContactIn"];

export const contactKeys = {
  all: ["contacts"] as const,
  one: (id: number) => ["contacts", id] as const,
  impact: (id: number) => ["contacts", id, "delete-impact"] as const,
};

export function useContacts() {
  return useQuery({ queryKey: contactKeys.all, queryFn: () => unwrap(client.GET("/api/contacts")) });
}

export function useContact(id: number) {
  return useQuery({
    queryKey: contactKeys.one(id),
    queryFn: () => unwrap(client.GET("/api/contacts/{contact_id}", { params: { path: { contact_id: id } } })),
  });
}

export function useContactDeleteImpact(id: number | null) {
  return useQuery({
    queryKey: contactKeys.impact(id ?? 0),
    enabled: id != null,
    staleTime: 0,
    queryFn: () =>
      unwrap(client.GET("/api/contacts/{contact_id}/delete-impact", { params: { path: { contact_id: id! } } })),
  });
}

export function useSaveContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: ContactInput }) =>
      id == null
        ? unwrap(client.POST("/api/contacts", { body }))
        : unwrap(client.PUT("/api/contacts/{contact_id}", { params: { path: { contact_id: id } }, body })),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useDeleteContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      unwrap(client.DELETE("/api/contacts/{contact_id}", { params: { path: { contact_id: id } } })),
    onSuccess: (_d, id) => afterDelete(qc, contactKeys.one(id)),
  });
}
