import { toast } from "sonner";
import { ApiError } from "./api";
import { blankToNull, idOrNull, showServerErrors } from "./forms";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

beforeEach(() => vi.mocked(toast.error).mockClear());

test("422 messages land on the form's own fields, with no toast", () => {
  const setError = vi.fn();
  const err = new ApiError("Please check", 422, { name: "Too short", email: "Not an email" });
  showServerErrors(err, setError, ["name", "email"]);
  expect(setError).toHaveBeenCalledWith("name", { type: "server", message: "Too short" });
  expect(setError).toHaveBeenCalledWith("email", { type: "server", message: "Not an email" });
  expect(toast.error).not.toHaveBeenCalled();
});

test("a 422 about fields the form doesn't have becomes a toast", () => {
  const setError = vi.fn();
  showServerErrors(new ApiError("Please check the highlighted fields", 422, { body: "Bad" }), setError, ["name"]);
  expect(setError).not.toHaveBeenCalled();
  expect(toast.error).toHaveBeenCalledWith("Please check the highlighted fields");
});

test("other failures become a toast with their message", () => {
  showServerErrors(new ApiError("The server answered 500", 500), vi.fn(), ["name"]);
  expect(toast.error).toHaveBeenCalledWith("The server answered 500");
});

test("something that is not an error gets a plain apology", () => {
  showServerErrors("weird", vi.fn(), ["name"]);
  expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again.");
});

test("blank text becomes null and other text is trimmed", () => {
  expect(blankToNull("   ")).toBeNull();
  expect(blankToNull("  Acme ")).toBe("Acme");
});

test("an empty pick becomes null and a picked id a number", () => {
  expect(idOrNull("")).toBeNull();
  expect(idOrNull("12")).toBe(12);
});
