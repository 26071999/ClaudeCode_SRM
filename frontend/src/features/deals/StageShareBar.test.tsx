import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderPage } from "../../test/render";
import { type StageShare, StageShareBar } from "./StageShareBar";

const stages: StageShare[] = [
  { stage: "new", count: 1, value: 4000, expected: 800, share_pct: 25 },
  { stage: "qualified", count: 0, value: 0, expected: 0, share_pct: 0 },
  { stage: "proposal", count: 3, value: 12000, expected: 7200, share_pct: 75 },
  { stage: "negotiation", count: 0, value: 0, expected: 0, share_pct: 0 },
];

test("the bar shows only stages with value; the legend lists every stage", () => {
  renderPage(<StageShareBar stages={stages} />);
  const bar = screen.getByLabelText("Open value by stage");
  expect(within(bar).getAllByRole("link")).toHaveLength(2);
  expect(within(bar).getByRole("link", { name: "Proposal: $12,000, 75%" })).toHaveAttribute(
    "href",
    "/pipeline#proposal",
  );
  expect(screen.getByRole("link", { name: /Qualified\s*0 deals · 0%/ })).toHaveAttribute("href", "/pipeline#qualified");
  expect(screen.getByRole("link", { name: /Proposal\s*3 deals · 75%/ })).toHaveTextContent("expected $7,200");
});

test.each([
  ["a part of the bar", "New: $4,000, 25%", "new"],
  ["a legend entry", /Qualifieds*0 deals/, "qualified"],
])("picking %s reports the stage and opens the board at that column", async (_where, name, stage) => {
  const user = userEvent.setup();
  const onPick = vi.fn();
  const { router } = renderPage(<StageShareBar stages={stages} onPick={onPick} />);
  await user.click(screen.getByRole("link", { name }));
  expect(onPick).toHaveBeenCalledWith(stage);
  expect(router.state.location).toMatchObject({ pathname: "/pipeline", hash: `#${stage}` });
});
