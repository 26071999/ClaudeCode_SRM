import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { afterDelete } from "../../lib/afterDelete";
import { client, type Schemas, unwrap } from "../../lib/api";

export type Organization = Schemas["OrganizationOut"];
export type OrganizationDetail = Schemas["OrganizationDetail"];
export type OrganizationInput = Schemas["OrganizationIn"];

export const orgKeys = {
  all: ["organizations"] as const,
  one: (id: number) => ["organizations", id] as const,
  impact: (id: number) => ["organizations", id, "delete-impact"] as const,
};

export function useOrganizations() {
  return useQuery({ queryKey: orgKeys.all, queryFn: () => unwrap(client.GET("/api/organizations")) });
}

export function useOrganization(id: number) {
  return useQuery({
    queryKey: orgKeys.one(id),
    queryFn: () => unwrap(client.GET("/api/organizations/{org_id}", { params: { path: { org_id: id } } })),
  });
}

export function useOrganizationDeleteImpact(id: number | null) {
  return useQuery({
    queryKey: orgKeys.impact(id ?? 0),
    enabled: id != null,
    staleTime: 0,
    queryFn: () =>
      unwrap(client.GET("/api/organizations/{org_id}/delete-impact", { params: { path: { org_id: id! } } })),
  });
}

export function useSaveOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: OrganizationInput }) =>
      id == null
        ? unwrap(client.POST("/api/organizations", { body }))
        : unwrap(client.PUT("/api/organizations/{org_id}", { params: { path: { org_id: id } }, body })),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useDeleteOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      unwrap(client.DELETE("/api/organizations/{org_id}", { params: { path: { org_id: id } } })),
    onSuccess: (_d, id) => afterDelete(qc, orgKeys.one(id)),
  });
}
