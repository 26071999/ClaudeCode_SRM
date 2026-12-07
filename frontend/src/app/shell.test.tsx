// The app shell around every page: the rail, the breadcrumbs, the not-found route and "Add deal".
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeApi } from "../test/fakeApi";
import { renderApp } from "../test/render";
// Load the whole app while collecting tests, so the first test is not slowed by the import.
import "./routes";
import { anOrganization } from "../test/samples";

const harbor = anOrganization();
const harborDetail = { ...harbor, contacts: [], deals: [] };

const rail = () => screen.getByRole("navigation", { name: "Main" });
const breadcrumb = () => screen.getByRole("navigation", { name: "Breadcrumb" });

test("the rail marks the current section and moves between sections", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations": [harbor], "GET /api/contacts": [] });
  await renderApp("/organizations");

  expect(within(rail()).getByRole("link", { name: "Organizations" })).toHaveAttribute("aria-current", "page");
  expect(within(rail()).getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");

  await user.click(within(rail()).getByRole("link", { name: "Contacts" }));
  expect(within(rail()).getByRole("link", { name: "Contacts" })).toHaveAttribute("aria-current", "page");
  expect(within(breadcrumb()).getByText("Contacts")).toBeInTheDocument();
});

test("a list page shows its name as the last breadcrumb", async () => {
  fakeApi({ "GET /api/organizations": [harbor] });
  await renderApp("/organizations");
  expect(breadcrumb()).toHaveTextContent("Accountable / Organizations");
  expect(within(breadcrumb()).getByRole("link", { name: "Accountable" })).toHaveAttribute("href", "/");
});

test("a record page names itself in the breadcrumbs and the browser tab", async () => {
  fakeApi({ "GET /api/organizations/:id": harborDetail });
  await renderApp("/organizations/1");

  expect(await screen.findByRole("heading", { name: "Harbor Health" })).toBeInTheDocument();
  expect(breadcrumb()).toHaveTextContent("Accountable / Organizations / Harbor Health");
  expect(within(breadcrumb()).getByRole("link", { name: "Organizations" })).toHaveAttribute("href", "/organizations");
  expect(document.title).toBe("Harbor Health · Accountable");
});

test("leaving a record page puts the plain title back", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations/:id": harborDetail, "GET /api/deals": [] });
  await renderApp("/organizations/1");
  await screen.findByRole("heading", { name: "Harbor Health" });

  await user.click(within(rail()).getByRole("link", { name: "Deals" }));
  expect(document.title).toBe("Accountable");
  expect(breadcrumb()).toHaveTextContent("Accountable / Deals");
});

test("an unknown address shows the not-found page with a way home", async () => {
  await renderApp("/no-such-page");
  expect(screen.getByText("This page doesn't exist.")).toBeInTheDocument();
  expect(breadcrumb()).toHaveTextContent("Not found");
  expect(screen.getByRole("link", { name: "Go to the dashboard" })).toHaveAttribute("href", "/");
});

test("the top bar's Add deal opens the deal drawer from any page", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations": [harbor], "GET /api/contacts": [] });
  await renderApp("/organizations");

  await user.click(screen.getByRole("button", { name: "Add deal" }));
  expect(await screen.findByRole("dialog", { name: "Add deal" })).toBeInTheDocument();
});

test("the home mark leads to the dashboard", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations": [harbor] });
  const { router } = await renderApp("/organizations");
  await user.click(screen.getByRole("link", { name: "Accountable home" }));
  expect(router.state.location.pathname).toBe("/");
  expect(within(rail()).getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
});
