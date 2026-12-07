import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeApi } from "../../test/fakeApi";
import { renderPage } from "../../test/render";
import { aDeal } from "../../test/samples";
import { AddDealProvider, useAddDeal } from "./AddDealDrawer";
import type { Deal } from "./hooks";

function AddQualified({ onSaved }: { onSaved: (deal: Deal) => void }) {
  const addDeal = useAddDeal();
  return <button onClick={() => addDeal.open({ stage: "qualified", onSaved })}>Add a qualified deal</button>;
}

test("opening with a stage starts the deal there and hands back the saved deal", async () => {
  const user = userEvent.setup();
  const saved = aDeal({ id: 4, name: "Elm upgrade", stage: "qualified" });
  fakeApi({ "POST /api/deals": saved });
  const onSaved = vi.fn();
  renderPage(
    <AddDealProvider>
      <AddQualified onSaved={onSaved} />
    </AddDealProvider>,
  );
  await user.click(screen.getByRole("button", { name: "Add a qualified deal" }));
  const drawer = await screen.findByRole("dialog", { name: "Add deal" });
  expect(within(drawer).getByLabelText("Stage")).toHaveValue("qualified");
  expect(within(drawer).getByLabelText("Probability (%)")).toHaveValue(40);
  expect(within(drawer).getByLabelText("Deal name")).toHaveFocus();
  await user.type(within(drawer).getByLabelText("Deal name"), "Elm upgrade");
  await user.type(within(drawer).getByLabelText("Value (USD)"), "100");
  await user.click(within(drawer).getByRole("button", { name: "Add deal" }));
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("using it outside the provider is a clear programming error", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  function Orphan() {
    useAddDeal();
    return null;
  }
  expect(() => render(<Orphan />)).toThrow("useAddDeal needs AddDealProvider");
});
