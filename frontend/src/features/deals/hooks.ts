import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { afterDelete } from "../../lib/afterDelete";
import { client, type Schemas, unwrap } from "../../lib/api";
import type { Stage } from "./stages";

export type Deal = Schemas["DealOut"];
export type DealDetail = Schemas["DealDetail"];
export type DealCreate = Schemas["DealIn"];
export type DealUpdate = Schemas["DealUpdate"];

export const dealKeys = {
  all: ["deals"] as const,
  one: (id: number) => ["deals", id] as const,
  impact: (id: number) => ["deals", id, "delete-impact"] as const,
};

export function useDeals() {
  return useQuery({ queryKey: dealKeys.all, queryFn: () => unwrap(client.GET("/api/deals")) });
}

export function useDeal(id: number) {
  return useQuery({
    queryKey: dealKeys.one(id),
    queryFn: () => unwrap(client.GET("/api/deals/{deal_id}", { params: { path: { deal_id: id } } })),
  });
}

export function useDealDeleteImpact(id: number | null) {
  return useQuery({
    queryKey: dealKeys.impact(id ?? 0),
    enabled: id != null,
    staleTime: 0,
    queryFn: () => unwrap(client.GET("/api/deals/{deal_id}/delete-impact", { params: { path: { deal_id: id! } } })),
  });
}

export function useCreateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: DealCreate) => unwrap(client.POST("/api/deals", { body })),
    onSuccess: () => qc.invalidateQueries(),
  });
}

/** PUT a deal. Leave probability or close_date out to let the stage rules fill them (concern 12). */
export function useUpdateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: DealUpdate }) =>
      unwrap(client.PUT("/api/deals/{deal_id}", { params: { path: { deal_id: id } }, body })),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function moveDeal(id: number, stage: Stage, index: number) {
  return unwrap(
    client.POST("/api/deals/{deal_id}/move", { params: { path: { deal_id: id } }, body: { stage, index } }),
  );
}

export function useDeleteDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => unwrap(client.DELETE("/api/deals/{deal_id}", { params: { path: { deal_id: id } } })),
    onSuccess: (_d, id) => afterDelete(qc, dealKeys.one(id)),
  });
}
