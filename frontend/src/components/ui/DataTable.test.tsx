import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { type ColumnDef, DataTable, matchesSearch, orderSort } from "./DataTable";

type Row = { name: string; stage: string; value: number; close: string | null };

const ROWS: Row[] = [
  { name: "Fleet pilot", stage: "proposal", value: 900, close: "2027-01-20" },
  { name: "acme renewal", stage: "new", value: 12000, close: null },
  { name: "Clinic suite", stage: "won", value: 100, close: "2026-12-01" },
  { name: "Dock scheduling", stage: "qualified", value: 27700, close: "2026-11-30" },
];

const STAGE_ORDER = ["new", "qualified", "proposal", "negotiation", "won", "lost"];

const columns: ColumnDef<Row, unknown>[] = [
  { id: "name", header: "Name", accessorFn: (r) => r.name, sortingFn: "text" },
  { id: "stage", header: "Stage", accessorFn: (r) => r.stage, sortingFn: orderSort(STAGE_ORDER, (r: Row) => r.stage) },
  { id: "value", header: "Value", accessorFn: (r) => r.value },
  { id: "close", header: "Close date", accessorFn: (r) => r.close ?? undefined, sortUndefined: "last" },
];

function Harness({ initial = "" }: { initial?: string }) {
  const [q, setQ] = useState(initial);
  return (
    <>
      <input aria-label="search" value={q} onChange={(e) => setQ(e.target.value)} />
      <DataTable
        data={ROWS}
        columns={columns}
        search={q}
        searchText={(r) => [r.name, r.stage]}
        onClearSearch={() => setQ("")}
        noun="deals"
      />
    </>
  );
}

const firstColumn = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((r) => within(r).getAllByRole("cell")[0].textContent);

const header = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}`) });

test("search ignores case and matches any given column", async () => {
  const user = userEvent.setup();
  render(<Harness />);
  await user.type(screen.getByLabelText("search"), "ACME");
  expect(firstColumn()).toEqual(["acme renewal"]);
  await user.clear(screen.getByLabelText("search"));
  await user.type(screen.getByLabelText("search"), "qualif");
  expect(firstColumn()).toEqual(["Dock scheduling"]);
});

test("three clicks: ascending, descending, then back to the original order", async () => {
  const user = userEvent.setup();
  render(<Harness />);
  const original = firstColumn();
  await user.click(header("Name"));
  expect(firstColumn()).toEqual(["acme renewal", "Clinic suite", "Dock scheduling", "Fleet pilot"]);
  await user.click(header("Name"));
  expect(firstColumn()).toEqual(["Fleet pilot", "Dock scheduling", "Clinic suite", "acme renewal"]);
  await user.click(header("Name"));
  expect(firstColumn()).toEqual(original);
});

test("stage sorts in pipeline order, not A to Z", async () => {
  const user = userEvent.setup();
  render(<Harness />);
  await user.click(header("Stage"));
  expect(firstColumn()).toEqual(["acme renewal", "Dock scheduling", "Fleet pilot", "Clinic suite"]);
});

test("numbers sort as numbers", async () => {
  const user = userEvent.setup();
  render(<Harness />);
  await user.click(header("Value"));
  expect(firstColumn()).toEqual(["Clinic suite", "Fleet pilot", "acme renewal", "Dock scheduling"]);
});

test("empty values sort last both ways (concern 11)", async () => {
  const user = userEvent.setup();
  render(<Harness />);
  await user.click(header("Close date"));
  expect(firstColumn()).toEqual(["Dock scheduling", "Clinic suite", "Fleet pilot", "acme renewal"]);
  await user.click(header("Close date"));
  expect(firstColumn()).toEqual(["Fleet pilot", "Clinic suite", "Dock scheduling", "acme renewal"]);
});

test("no matches shows plain words and a Clear search button (R3.8)", async () => {
  const user = userEvent.setup();
  render(<Harness initial="zzz" />);
  expect(screen.getByText('No deals match "zzz".')).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Clear search" }));
  expect(firstColumn()).toHaveLength(4);
});

test("an empty list says so, in the page's own words if given", () => {
  const { rerender } = render(<DataTable data={[] as Row[]} columns={columns} noun="deals" />);
  expect(screen.getByText("No deals yet.")).toBeInTheDocument();
  rerender(<DataTable data={[] as Row[]} columns={columns} emptyText="Add your first deal." />);
  expect(screen.getByText("Add your first deal.")).toBeInTheDocument();
});

test("no matches without a way to clear shows no Clear search button", () => {
  render(<DataTable data={ROWS} columns={columns} search="zzz" searchText={(r) => [r.name]} />);
  expect(screen.getByText('No records match "zzz".')).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument();
});

test("a row opens by click or Enter, and is named for screen readers", async () => {
  const user = userEvent.setup();
  const onRowClick = vi.fn();
  render(<DataTable data={ROWS} columns={columns} onRowClick={onRowClick} rowLabel={(r) => `Open ${r.name}`} />);
  await user.click(screen.getByRole("row", { name: "Open Fleet pilot" }));
  expect(onRowClick).toHaveBeenLastCalledWith(ROWS[0]);

  screen.getByRole("row", { name: "Open Clinic suite" }).focus();
  await user.keyboard("{Enter}");
  expect(onRowClick).toHaveBeenLastCalledWith(ROWS[2]);
  await user.keyboard("{Space}");
  expect(onRowClick).toHaveBeenCalledTimes(2);
});

test("rows without a click handler are not focusable and ignore Enter", async () => {
  const user = userEvent.setup();
  render(<DataTable data={ROWS} columns={columns} />);
  const row = screen.getAllByRole("row")[1];
  expect(row).not.toHaveAttribute("tabindex");
  row.focus();
  await user.keyboard("{Enter}");
  expect(firstColumn()).toHaveLength(4);
});

test("headers say how the table is sorted; unsortable columns are plain text", async () => {
  const user = userEvent.setup();
  const withActions: ColumnDef<Row, unknown>[] = [
    { id: "value", header: "Value", accessorFn: (r) => r.value, meta: { align: "right" } },
    { id: "actions", header: "Actions", enableSorting: false, cell: () => "edit", meta: { align: "right" } },
  ];
  render(<DataTable data={ROWS} columns={withActions} />);
  const valueHeader = screen.getByRole("columnheader", { name: /^Value/ });
  expect(valueHeader).toHaveAttribute("aria-sort", "none");
  expect(screen.getByRole("columnheader", { name: "Actions" })).not.toHaveAttribute("aria-sort");
  expect(screen.queryByRole("button", { name: /^Actions/ })).not.toBeInTheDocument();

  await user.click(header("Value"));
  expect(valueHeader).toHaveAttribute("aria-sort", "ascending");
  await user.click(header("Value"));
  expect(valueHeader).toHaveAttribute("aria-sort", "descending");
});

test("a blank search matches everything; empty values never match", () => {
  expect(matchesSearch([null], "  ")).toBe(true);
  expect(matchesSearch([null, undefined, 42], "4")).toBe(true);
  expect(matchesSearch([null, undefined], "a")).toBe(false);
});
