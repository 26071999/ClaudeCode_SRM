import { useMutation, useQueryClient } from "@tanstack/react-query";
import { client, type Schemas, unwrap } from "../../lib/api";

export type Activity = Schemas["ActivityOut"];
export type ActivityInput = Schemas["ActivityIn"];
export type TimelineItem = Schemas["TimelineItem"];

export function useSaveActivity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: ActivityInput }) =>
      id == null
        ? unwrap(client.POST("/api/activities", { body }))
        : unwrap(client.PUT("/api/activities/{activity_id}", { params: { path: { activity_id: id } }, body })),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useSetActivityDone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, done }: { id: number; done: boolean }) =>
      unwrap(client.PATCH("/api/activities/{activity_id}", { params: { path: { activity_id: id } }, body: { done } })),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useDeleteActivity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      unwrap(client.DELETE("/api/activities/{activity_id}", { params: { path: { activity_id: id } } })),
    onSuccess: () => qc.invalidateQueries(),
  });
}
