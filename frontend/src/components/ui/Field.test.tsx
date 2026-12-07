import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Field, Input, Select, Textarea } from "./Field";

test("the label names the control and a hint shows underneath", () => {
  render(
    <Field label="Name" hint="As it appears on invoices">
      {(p) => <Input {...p} />}
    </Field>,
  );
  const input = screen.getByRole("textbox", { name: "Name" });
  expect(input).not.toBeInvalid();
  expect(screen.getByText("As it appears on invoices")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("an error marks the control invalid and is announced in place of the hint", () => {
  render(
    <Field label="Email" hint="Work email" error="Enter a valid email">
      {(p) => <Input {...p} />}
    </Field>,
  );
  const input = screen.getByRole("textbox", { name: "Email" });
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription("Enter a valid email");
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email");
  expect(screen.queryByText("Work email")).not.toBeInTheDocument();
});

test("select and textarea work as labelled controls", async () => {
  const user = userEvent.setup();
  render(
    <>
      <Field label="Stage">
        {(p) => (
          <Select {...p} defaultValue="new">
            <option value="new">New</option>
            <option value="won">Won</option>
          </Select>
        )}
      </Field>
      <Field label="Notes">{(p) => <Textarea {...p} />}</Field>
    </>,
  );
  await user.selectOptions(screen.getByRole("combobox", { name: "Stage" }), "won");
  expect(screen.getByRole("combobox", { name: "Stage" })).toHaveValue("won");
  await user.type(screen.getByRole("textbox", { name: "Notes" }), "Call back");
  expect(screen.getByRole("textbox", { name: "Notes" })).toHaveValue("Call back");
});
