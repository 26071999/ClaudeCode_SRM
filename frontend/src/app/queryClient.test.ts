import { ApiError } from "../lib/api";
import { queryClient } from "./queryClient";

const shouldRetry = (count: number, error: unknown) => {
  const retry = queryClient.getDefaultOptions().queries?.retry;
  if (typeof retry !== "function") throw new Error("expected a retry policy");
  return retry(count, error as Error);
};

test("a client error such as a 404 or 422 is not retried: asking again won't help", () => {
  expect(shouldRetry(0, new ApiError("Not found", 404))).toBe(false);
  expect(shouldRetry(0, new ApiError("Check the fields", 422))).toBe(false);
});

test("server and network failures are retried twice, then given up", () => {
  expect(shouldRetry(0, new ApiError("Down", 500))).toBe(true);
  expect(shouldRetry(1, new ApiError("No server", 0))).toBe(true);
  expect(shouldRetry(2, new ApiError("Down", 500))).toBe(false);
  expect(shouldRetry(0, new TypeError("fetch failed"))).toBe(true);
});
