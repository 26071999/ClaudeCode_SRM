import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiError } from "../../lib/api";
import { OrganizationForm } from "./OrganizationForm";

test("name is required before sending (R2.10)", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  render(<OrganizationForm onSubmit={onSubmit} onCancel={() => {}} />);
  await user.click(screen.getByRole("button", { name: "Add organization" }));
  expect(await screen.findByText("Name is required")).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

test("sends trimmed values with blanks as null", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn().mockResolvedValue({});
  render(<OrganizationForm onSubmit={onSubmit} onCancel={() => {}} />);
  await user.type(screen.getByLabelText("Name"), "  Harbor Health ");
  await user.type(screen.getByLabelText("Industry"), "Healthcare");
  await user.click(screen.getByRole("button", { name: "Add organization" }));
  expect(onSubmit).toHaveBeenCalledWith({ name: "Harbor Health", industry: "Healthcare", website: null, notes: null });
});

test("a server field error shows on that field", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn().mockRejectedValue(new ApiError("bad", 422, { website: "Too long" }));
  render(<OrganizationForm onSubmit={onSubmit} onCancel={() => {}} />);
  await user.type(screen.getByLabelText("Name"), "X");
  await user.click(screen.getByRole("button", { name: "Add organization" }));
  expect(await screen.findByText("Too long")).toBeInTheDocument();
});
