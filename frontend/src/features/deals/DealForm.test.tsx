import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { todayISO } from "../../lib/format";
import { DealForm, dealSchema } from "./DealForm";
import type { Deal } from "./hooks";

const valid = {
  name: "x",
  organization_id: "",
  contact_id: "",
  stage: "new",
  value: "10",
  probability: "",
  close_date: "",
};

test("the Zod rules match the server's (R2.10)", () => {
  expect(dealSchema.safeParse(valid).success).toBe(true);
  const fails = (patch: object) => {
    const r = dealSchema.safeParse({ ...valid, ...patch });
    return r.success ? [] : r.error.issues.map((i) => i.path[0]);
  };
  expect(fails({ name: "  " })).toEqual(["name"]);
  expect(fails({ value: "" })).toEqual(["value"]);
  expect(fails({ value: "-1" })).toEqual(["value"]);
  expect(fails({ value: "0" })).toEqual([]);
  expect(fails({ value: "10.55" })).toEqual([]);
  expect(fails({ value: "10.50" })).toEqual([]);
  expect(fails({ value: "0.1" })).toEqual([]);
  expect(fails({ value: "10.555" })).toEqual(["value"]);
  expect(fails({ value: "0.00001" })).toEqual(["value"]);
  expect(fails({ probability: "101" })).toEqual(["probability"]);
  expect(fails({ probability: "50.5" })).toEqual(["probability"]);
  expect(fails({ probability: "100" })).toEqual([]);
  expect(fails({ stage: "done" })).toEqual(["stage"]);
});

function renderForm(initial?: Deal, onSubmit = vi.fn().mockResolvedValue({})) {
  render(<DealForm initial={initial} organizations={[]} contacts={[]} onSubmit={onSubmit} onCancel={() => {}} />);
  return onSubmit;
}

test("required fields show before sending", async () => {
  const user = userEvent.setup();
  const onSubmit = renderForm();
  await user.click(screen.getByRole("button", { name: "Add deal" }));
  expect(await screen.findByText("Name is required")).toBeInTheDocument();
  expect(screen.getByText("Value is required")).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

test("changing the stage refills the probability (R2.1)", async () => {
  const user = userEvent.setup();
  renderForm();
  const prob = screen.getByLabelText("Probability (%)");
  expect(prob).toHaveValue(20);
  await user.selectOptions(screen.getByLabelText("Stage"), "proposal");
  expect(prob).toHaveValue(60);
});

test("a typed probability is kept when the stage changes (concern 12)", async () => {
  const user = userEvent.setup();
  const onSubmit = renderForm();
  await user.type(screen.getByLabelText("Deal name"), "Renewal");
  await user.type(screen.getByLabelText("Value (USD)"), "5000");
  const prob = screen.getByLabelText("Probability (%)");
  await user.clear(prob);
  await user.type(prob, "35");
  await user.selectOptions(screen.getByLabelText("Stage"), "negotiation");
  expect(prob).toHaveValue(35);
  await user.click(screen.getByRole("button", { name: "Add deal" }));
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ name: "Renewal", stage: "negotiation", value: 5000, probability: 35 }),
  );
});

const existing: Deal = {
  id: 7,
  name: "Renewal",
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage: "proposal",
  value: 1000,
  probability: 65,
  close_date: "2026-09-30",
  position: 0,
  expected_revenue: 650,
  is_late: false,
  created_at: "2026-01-01T00:00:00",
  updated_at: "2026-01-01T00:00:00",
};

test("editing leaves out untouched probability and close date, so the server's stage rules apply", async () => {
  const user = userEvent.setup();
  const onSubmit = renderForm(existing);
  await user.selectOptions(screen.getByLabelText("Stage"), "won");
  expect(screen.getByLabelText("Probability (%)")).toHaveValue(100);
  expect(screen.getByLabelText("Close date")).toHaveValue(todayISO());
  await user.click(screen.getByRole("button", { name: "Save changes" }));
  const body = onSubmit.mock.calls[0][0];
  expect(body.stage).toBe("won");
  expect(body).not.toHaveProperty("probability");
  expect(body).not.toHaveProperty("close_date");
});

test("editing sends a typed close date so it wins (concern 12)", async () => {
  const user = userEvent.setup();
  const onSubmit = renderForm(existing);
  await user.selectOptions(screen.getByLabelText("Stage"), "won");
  const close = screen.getByLabelText("Close date");
  await user.clear(close);
  await user.type(close, "2026-06-01");
  await user.click(screen.getByRole("button", { name: "Save changes" }));
  expect(onSubmit.mock.calls[0][0]).toMatchObject({ stage: "won", close_date: "2026-06-01" });
});
