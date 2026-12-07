import { ApiError, toApiError, unwrap } from "./api";

test("a 422 body becomes one message per field", () => {
  const err = toApiError(422, {
    detail: [
      { loc: ["body", "name"], msg: "String should have at least 1 character", type: "string_too_short" },
      { loc: ["body", "contact_id"], msg: "Value error, Choose a contact or a deal", type: "value_error" },
      { loc: ["body", "name"], msg: "second message for name is ignored", type: "x" },
    ],
  });
  expect(err).toBeInstanceOf(ApiError);
  expect(err.status).toBe(422);
  expect(err.fieldErrors).toEqual({
    name: "String should have at least 1 character",
    contact_id: "Choose a contact or a deal",
  });
});

test("a 404 becomes a clear not-found error", () => {
  const err = toApiError(404, { detail: "Deal not found" });
  expect(err.notFound).toBe(true);
  expect(err.message).toBe("Deal not found");
});

test("unwrap returns data on success and throws on failure", async () => {
  const ok = new Response("{}", { status: 200 });
  await expect(unwrap(Promise.resolve({ data: { a: 1 }, response: ok }))).resolves.toEqual({ a: 1 });
  const bad = new Response("{}", { status: 404 });
  await expect(unwrap(Promise.resolve({ error: { detail: "Contact not found" }, response: bad }))).rejects.toMatchObject({
    status: 404,
    message: "Contact not found",
  });
  await expect(unwrap(Promise.reject(new TypeError("fetch failed")))).rejects.toMatchObject({ status: 0 });
});
