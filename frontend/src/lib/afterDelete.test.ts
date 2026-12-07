import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterDelete } from "./afterDelete";

test("a deleted record's watched queries are not refetched; everything else is", async () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const fetched: string[] = [];
  const fn = (name: string) => async () => {
    fetched.push(name);
    return name;
  };
  // The open record page watches its detail; the list is watched too; an unwatched other record sits in cache.
  const detail = new QueryObserver(qc, { queryKey: ["contacts", 42], queryFn: fn("detail") });
  const list = new QueryObserver(qc, { queryKey: ["contacts"], queryFn: fn("list") });
  const offDetail = detail.subscribe(() => {});
  const offList = list.subscribe(() => {});
  await qc.prefetchQuery({ queryKey: ["contacts", 7], queryFn: fn("other") });
  await qc.prefetchQuery({ queryKey: ["contacts", 42, "delete-impact"], queryFn: fn("impact") });
  await new Promise((r) => setTimeout(r, 0));
  fetched.length = 0;

  await afterDelete(qc, ["contacts", 42]);

  expect(fetched).toEqual(["list"]);
  expect(qc.getQueryCache().find({ queryKey: ["contacts", 42], exact: true })).toBeDefined(); // still watched, kept
  expect(qc.getQueryCache().find({ queryKey: ["contacts", 42, "delete-impact"], exact: true })).toBeUndefined(); // unwatched, removed
  expect(qc.getQueryCache().find({ queryKey: ["contacts", 7], exact: true })?.state.isInvalidated).toBe(true);
  offDetail();
  offList();
});
