import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Drawer } from "./Drawer";
import { FormFooter } from "./FormFooter";

test("opens with its title and description, and focuses the marked field", async () => {
  render(
    <Drawer open onOpenChange={() => {}} title="Add contact" description="People you work with">
      <input aria-label="First" />
      <input aria-label="Name" data-autofocus />
    </Drawer>,
  );
  const dialog = screen.getByRole("dialog", { name: "Add contact" });
  expect(dialog).toHaveAccessibleDescription("People you work with");
  expect(await screen.findByRole("textbox", { name: "Name" })).toHaveFocus();
});

test("with no marked field, focus goes to the first focusable element", async () => {
  render(
    <Drawer open onOpenChange={() => {}} title="Edit deal">
      <input aria-label="First" />
    </Drawer>,
  );
  // Without a description the title doubles as one, for screen readers.
  expect(screen.getByRole("dialog", { name: "Edit deal" })).toHaveAccessibleDescription("Edit deal");
  expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
});

test("the close button and Escape ask to close", async () => {
  const user = userEvent.setup();
  const onOpenChange = vi.fn();
  render(
    <Drawer open onOpenChange={onOpenChange} title="Add deal">
      <p>Form</p>
    </Drawer>,
  );
  await user.click(screen.getByRole("button", { name: "Close" }));
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  onOpenChange.mockClear();
  await user.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
});

test("closed, it shows nothing", () => {
  render(
    <Drawer open={false} onOpenChange={() => {}} title="Add deal">
      <p>Form</p>
    </Drawer>,
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("the form footer cancels, submits, and shows when it is saving", async () => {
  const user = userEvent.setup();
  const onCancel = vi.fn();
  const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
  const { rerender } = render(
    <form onSubmit={onSubmit}>
      <FormFooter onCancel={onCancel} submitLabel="Save deal" />
    </form>,
  );
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onSubmit).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Save deal" }));
  expect(onSubmit).toHaveBeenCalledTimes(1);

  rerender(
    <form onSubmit={onSubmit}>
      <FormFooter onCancel={onCancel} submitLabel="Save deal" busy />
    </form>,
  );
  expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
});
