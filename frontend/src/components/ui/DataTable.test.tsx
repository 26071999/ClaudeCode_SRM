import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { type ColumnDef, DataTable, orderSort } from "./DataTable";

type Row = { name: string; stage: string; value: number; close: string | null };

const ROWS: Row[] = [
  { name: "Fleet pilot", stage: "proposal", value: 900, close: "2027-01-20" },
  { name: "acme renewal", stage: "new", value: 12000, close: null },
  { name: "Clinic suite", stage: "won", value: 100, close: "2026-12-01" },
  { name: "Dock scheduling", stage: "qualified", value: 27700, close: "2026-11-30" },
];

const STAGE_ORDER = ["new", "qualified", "proposal", "negotiation", "won", "lost"];

const columns: ColumnDef<Row, any>[] = [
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
