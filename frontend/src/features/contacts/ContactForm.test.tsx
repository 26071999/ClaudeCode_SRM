import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ContactForm } from "./ContactForm";

const orgs = [{ id: 3, name: "Harbor Health" }];

test("name is required and the email is checked before sending (R2.10)", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  render(<ContactForm organizations={orgs} onSubmit={onSubmit} onCancel={() => {}} />);
  await user.type(screen.getByLabelText("Email"), "not-an-email");
  await user.click(screen.getByRole("button", { name: "Add contact" }));
  expect(await screen.findByText("Name is required")).toBeInTheDocument();
  expect(screen.getByText("Enter an email like name@example.com")).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

test("status defaults to lead and the organization is optional", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn().mockResolvedValue({});
  render(<ContactForm organizations={orgs} onSubmit={onSubmit} onCancel={() => {}} />);
  await user.type(screen.getByLabelText("Name"), "Dana Lee");
  await user.click(screen.getByRole("button", { name: "Add contact" }));
  expect(onSubmit).toHaveBeenCalledWith({
    name: "Dana Lee",
    status: "lead",
    organization_id: null,
    job_title: null,
    email: null,
    phone: null,
  });
});

test("an organization page pre-selects its organization", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn().mockResolvedValue({});
  render(<ContactForm organizations={orgs} defaultOrganizationId={3} onSubmit={onSubmit} onCancel={() => {}} />);
  await user.type(screen.getByLabelText("Name"), "Omar");
  await user.selectOptions(screen.getByLabelText("Status"), "customer");
  await user.click(screen.getByRole("button", { name: "Add contact" }));
  expect(onSubmit.mock.calls[0][0]).toMatchObject({ organization_id: 3, status: "customer" });
});
