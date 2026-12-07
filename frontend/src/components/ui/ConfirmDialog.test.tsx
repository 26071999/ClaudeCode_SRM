import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConfirmDialog } from "./ConfirmDialog";

function setup(onConfirm = vi.fn()) {
  const onOpenChange = vi.fn();
  render(
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title="Delete Acme Corp?"
      description="Its 4 contacts and 3 deals will stay, with no organization."
      onConfirm={onConfirm}
    />,
  );
  return { onConfirm, onOpenChange };
}

test("shows the impact text with the real counts", () => {
  setup();
  expect(screen.getByRole("alertdialog", { name: "Delete Acme Corp?" })).toBeInTheDocument();
  expect(screen.getByText("Its 4 contacts and 3 deals will stay, with no organization.")).toBeInTheDocument();
});

test("deletes only on confirm", async () => {
  const user = userEvent.setup();
  const { onConfirm, onOpenChange } = setup();
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onConfirm).not.toHaveBeenCalled();
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test("confirm runs the delete and closes", async () => {
  const user = userEvent.setup();
  const { onConfirm, onOpenChange } = setup();
  await user.click(screen.getByRole("button", { name: "Delete" }));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test("a failed delete keeps the box open", async () => {
  const user = userEvent.setup();
  const { onOpenChange } = setup(vi.fn().mockRejectedValue(new Error("nope")));
  await user.click(screen.getByRole("button", { name: "Delete" }));
  expect(onOpenChange).not.toHaveBeenCalledWith(false);
});
