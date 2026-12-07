// Read-only building blocks: panels, pills, money, record headers, loading and not-found states.
import { render, screen, within } from "@testing-library/react";
import { ApiError } from "../../lib/api";
import { renderPage } from "../../test/render";
import { LoadError, Loading } from "./Loading";
import { Money } from "./Money";
import { NotFound } from "./NotFound";
import { Panel, PanelHeader } from "./Panel";
import { Chip, LateTag, Pill, SoonTag } from "./Pill";
import { Dash, LinkedList, LinkedRow, RecordHeader } from "./Record";
import { TablePanel } from "./TablePanel";

test("money shows in full, or short for tight spaces", () => {
  render(
    <>
      <Money value={48200} />
      <Money value={48200} short />
    </>,
  );
  expect(screen.getByText("$48,200")).toBeInTheDocument();
  expect(screen.getByText("$48.2k")).toBeInTheDocument();
});

test("loading says what it is waiting for", () => {
  render(<Loading label="Loading deals" />);
  expect(screen.getByText("Loading deals...")).toBeInTheDocument();
  render(<Loading />);
  expect(screen.getByText("Loading...")).toBeInTheDocument();
});

test("a load error shows the server's message when there is one", () => {
  render(<LoadError error={new ApiError("Database is down", 500)} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Couldn't load this.Database is down");
});

test("an unexpected load error asks for a refresh", () => {
  render(<LoadError error={new Error("boom")} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Please refresh the page.");
});

test("not found names the missing thing and links to the dashboard", () => {
  renderPage(<NotFound what="deal" />);
  expect(screen.getByText("This deal doesn't exist.")).toBeInTheDocument();
  expect(screen.getByText("It may have been deleted.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Go to the dashboard" })).toHaveAttribute("href", "/");
});

test("a panel header shows its title, optional sub-line and action", () => {
  render(
    <Panel aria-label="Pipeline">
      <PanelHeader title="Pipeline" sub="12 open deals" action={<button type="button">Add</button>} />
    </Panel>,
  );
  const panel = screen.getByRole("region", { name: "Pipeline" });
  expect(within(panel).getByRole("heading", { name: "Pipeline" })).toBeInTheDocument();
  expect(within(panel).getByText("12 open deals")).toBeInTheDocument();
  expect(within(panel).getByRole("button", { name: "Add" })).toBeInTheDocument();
});

test("pills and tags show their words", () => {
  render(
    <>
      <Pill dot="bg-sea-green" tint="bg-sea-mist">
        Proposal
      </Pill>
      <LateTag />
      <LateTag>3 days late</LateTag>
      <SoonTag>Due soon</SoonTag>
      <Chip>60%</Chip>
    </>,
  );
  for (const text of ["Proposal", "Late", "3 days late", "Due soon", "60%"]) {
    expect(screen.getByText(text)).toBeInTheDocument();
  }
});

test("a record header shows the kicker, name, badges, actions and facts", () => {
  render(
    <RecordHeader
      kicker="Deal"
      title="Harbor rollout"
      badges={<LateTag />}
      actions={<button type="button">Edit</button>}
      facts={[
        { label: "Value", value: <Money value={12000} /> },
        { label: "Contact", value: <Dash /> },
      ]}
    />,
  );
  expect(screen.getByText("Deal")).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Harbor rolloutLate");
  expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  const facts = screen.getAllByRole("term").map((t) => [t.textContent, t.nextElementSibling?.textContent]);
  expect(facts).toEqual([
    ["Value", "$12,000"],
    ["Contact", "-"],
  ]);
});

test("a linked list shows its rows, or the empty words when there are none", () => {
  const { rerender } = render(
    <LinkedList title="Contacts (2)" empty="No contacts yet.">
      {[<LinkedRow key="a">Dana Lee</LinkedRow>, <LinkedRow key="b">Sam Solo</LinkedRow>]}
    </LinkedList>,
  );
  expect(screen.getByRole("heading", { name: "Contacts (2)" })).toBeInTheDocument();
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Dana Lee", "Sam Solo"]);

  rerender(
    <LinkedList title="Contacts (0)" empty="No contacts yet.">
      {[]}
    </LinkedList>,
  );
  expect(screen.getByText("No contacts yet.")).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});

test("a table panel shows its title with the count, the tools and the table", () => {
  const { rerender } = render(
    <TablePanel title="Deals" count={14} tools={<button type="button">Add deal</button>}>
      <p>the table</p>
    </TablePanel>,
  );
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Deals14");
  expect(screen.getByRole("button", { name: "Add deal" })).toBeInTheDocument();
  expect(screen.getByText("the table")).toBeInTheDocument();

  rerender(
    <TablePanel title="Deals" tools={null}>
      <p>the table</p>
    </TablePanel>,
  );
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Deals$/);
});
