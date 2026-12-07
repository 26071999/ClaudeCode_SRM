// Small interactive controls: buttons, checkbox, search box, row actions and links inside rows.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { renderPage } from "../../test/render";
import { Button, IconButton } from "./Button";
import { Checkbox } from "./Checkbox";
import { RowActions } from "./RowActions";
import { SearchBox } from "./SearchBox";
import { StopLink } from "./StopLink";

test("a button does not submit a form unless asked to", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
  render(
    <form onSubmit={onSubmit}>
      <Button variant="quiet" size="sm">
        Plain
      </Button>
      <IconButton aria-label="Icon" />
      <Button type="submit">Send</Button>
    </form>,
  );
  await user.click(screen.getByRole("button", { name: "Plain" }));
  await user.click(screen.getByRole("button", { name: "Icon" }));
  expect(onSubmit).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Send" }));
  expect(onSubmit).toHaveBeenCalledTimes(1);
});

test("the checkbox reports ticks and unticks", async () => {
  const user = userEvent.setup();
  const seen: boolean[] = [];
  function Harness() {
    const [checked, setChecked] = useState(false);
    return (
      <Checkbox
        label="Done"
        checked={checked}
        onChange={(c) => {
          seen.push(c);
          setChecked(c);
        }}
      />
    );
  }
  render(<Harness />);
  const box = screen.getByRole("checkbox", { name: "Done" });
  expect(box).not.toBeChecked();
  await user.click(box);
  expect(box).toBeChecked();
  await user.click(box);
  expect(box).not.toBeChecked();
  expect(seen).toEqual([true, false]);
});

test("the search box uses its placeholder as its name, and clears", async () => {
  const user = userEvent.setup();
  function Harness() {
    const [q, setQ] = useState("");
    return <SearchBox value={q} onChange={setQ} />;
  }
  render(<Harness />);
  const box = screen.getByRole("searchbox", { name: "Search" });
  expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument();
  await user.type(box, "acme");
  expect(box).toHaveValue("acme");
  await user.click(screen.getByRole("button", { name: "Clear search" }));
  expect(box).toHaveValue("");
});

test("the search box can have a name apart from its placeholder", () => {
  render(<SearchBox value="" onChange={() => {}} placeholder="Name or email" label="Search contacts" />);
  expect(screen.getByRole("searchbox", { name: "Search contacts" })).toHaveAttribute("placeholder", "Name or email");
});

test("row actions edit or delete without opening the row", async () => {
  const user = userEvent.setup();
  const onRow = vi.fn();
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  render(
    <table>
      <tbody>
        <tr onClick={onRow} onKeyDown={onRow}>
          <td>
            <RowActions name="Acme" onEdit={onEdit} onDelete={onDelete} />
          </td>
        </tr>
      </tbody>
    </table>,
  );
  await user.click(screen.getByRole("button", { name: "Edit Acme" }));
  await user.click(screen.getByRole("button", { name: "Delete Acme" }));
  screen.getByRole("button", { name: "Edit Acme" }).focus();
  await user.keyboard("{Enter}");
  expect(onEdit).toHaveBeenCalledTimes(2);
  expect(onDelete).toHaveBeenCalledTimes(1);
  expect(onRow).not.toHaveBeenCalled();
});

test("a link inside a clickable row opens its own page, not the row's", async () => {
  const user = userEvent.setup();
  const onRow = vi.fn();
  const { router } = renderPage(
    <table>
      <tbody>
        <tr onClick={onRow} onKeyDown={onRow}>
          <td>
            <StopLink to="/organizations/1">Harbor Health</StopLink>
          </td>
        </tr>
      </tbody>
    </table>,
  );
  await user.click(screen.getByRole("link", { name: "Harbor Health" }));
  expect(onRow).not.toHaveBeenCalled();
  expect(router.state.location.pathname).toBe("/organizations/1");
});
