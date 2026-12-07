import { useQuery } from "@tanstack/react-query";
import { client, type Schemas, unwrap } from "../../lib/api";

export type Dashboard = Schemas["Dashboard"];

export function useDashboard() {
  return useQuery({ queryKey: ["dashboard"], queryFn: () => unwrap(client.GET("/api/dashboard")) });
}
