import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ActivityForm } from "./ActivityForm";

const contacts = [{ id: 1, name: "Dana Lee" }];
const deals = [{ id: 2, name: "Enterprise renewal" }];
const NOW = new Date(2026, 11, 7, 14, 5);

test("needs a description and a contact or a deal (R2.10)", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  render(<ActivityForm contacts={contacts} deals={deals} now={NOW} onSubmit={onSubmit} onCancel={() => {}} />);
  await user.click(screen.getByRole("button", { name: "Log activity" }));
  expect(await screen.findByText("Description is required")).toBeInTheDocument();
  expect(screen.getByText("Choose a contact or a deal")).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

test("occurred at defaults to now and the page's record is filled in (R4.5)", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn().mockResolvedValue({});
  render(
    <ActivityForm contactId={1} contacts={contacts} deals={deals} now={NOW} onSubmit={onSubmit} onCancel={() => {}} />,
  );
  expect(screen.getByLabelText("When it happened")).toHaveValue("2026-12-07T14:05");
  expect(screen.getByLabelText("Contact")).toHaveValue("1");
  expect(screen.getByLabelText("Deal")).toHaveValue("");
  await user.click(screen.getByLabelText("Call"));
  await user.type(screen.getByLabelText("Description"), "Talked pricing");
  await user.selectOptions(screen.getByLabelText("Deal"), "2");
  await user.type(screen.getByLabelText("Follow-up date (optional)"), "2026-12-10");
  await user.click(screen.getByRole("button", { name: "Log activity" }));
  expect(onSubmit).toHaveBeenCalledWith({
    type: "call",
    description: "Talked pricing",
    occurred_at: "2026-12-07T14:05",
    follow_up_date: "2026-12-10",
    contact_id: 1,
    deal_id: 2,
    done: false,
  });
});

test("a deal page fills in its deal", () => {
  render(
    <ActivityForm dealId={2} contacts={contacts} deals={deals} now={NOW} onSubmit={vi.fn()} onCancel={() => {}} />,
  );
  expect(screen.getByLabelText("Deal")).toHaveValue("2");
});
