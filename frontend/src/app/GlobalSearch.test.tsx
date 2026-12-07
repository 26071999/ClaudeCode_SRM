// Search everything from the top bar: deals, contacts and organizations, by mouse or keyboard.
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeApi } from "../test/fakeApi";
import { renderApp } from "../test/render";
// Load the whole app while collecting tests, so the first test is not slowed by the import.
import "./routes";
import { aContact, aDeal, anOrganization } from "../test/samples";

function backend() {
  fakeApi({
    "GET /api/deals": [
      aDeal({ id: 7, name: "Harbor rollout", organization_name: "Harbor Health" }),
      aDeal({ id: 8, name: "Solo pilot", organization_name: null }),
    ],
    "GET /api/contacts": [
      aContact({ id: 3, name: "Dana Lee", email: "dana@harbor.example", organization_name: "Harbor Health" }),
      aContact({ id: 4, name: "Sam Solo", email: "sam@solo.example", organization_name: null }),
    ],
    "GET /api/organizations": [
      anOrganization({ id: 1, name: "Harbor Health", industry: "Healthcare" }),
      anOrganization({ id: 2, name: "Solo Works", industry: null }),
    ],
  });
}

const box = () => screen.getByRole("searchbox", { name: "Search everything" });
const results = () => screen.getByRole("listbox", { name: "Search results" });
const options = () => within(results()).getAllByRole("option");

async function start(url = "/no-such-page") {
  backend();
  const user = userEvent.setup();
  const app = await renderApp(url);
  return { user, ...app };
}

test("finds deals, contacts and organizations by name", async () => {
  const { user } = await start();
  await user.type(box(), "harbor");
  expect(await within(results()).findByText("Harbor rollout")).toBeInTheDocument();
  expect(within(results()).getByText("Dana Lee")).toBeInTheDocument();
  expect(within(results()).getAllByText("Harbor Health").length).toBeGreaterThan(0);
  expect(options()).toHaveLength(3);
});

test("a record with no organization or industry says what kind it is", async () => {
  const { user } = await start();
  await user.type(box(), "solo");
  await within(results()).findByText("Solo pilot");
  expect(within(results()).getByText("Deal")).toBeInTheDocument();
  expect(within(results()).getByText("Contact")).toBeInTheDocument();
  expect(within(results()).getByText("Organization")).toBeInTheDocument();
});

test("no match says so in plain words", async () => {
  const { user } = await start();
  await user.type(box(), "zebra ");
  expect(within(results()).getByText('Nothing matches "zebra".')).toBeInTheDocument();
});

test("blank input shows no results", async () => {
  const { user } = await start();
  await user.type(box(), "   ");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});

test("clicking a result opens it and clears the search", async () => {
  const { user, router } = await start();
  await user.type(box(), "dana");
  await user.click(await within(results()).findByRole("button", { name: /Dana Lee/ }));
  expect(router.state.location.pathname).toBe("/contacts/3");
  expect(box()).toHaveValue("");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});

test("arrow keys move the highlight and Enter opens the highlighted result", async () => {
  const { user, router } = await start();
  await user.type(box(), "harbor");
  await within(results()).findByText("Harbor rollout");
  expect(options()[0]).toHaveAttribute("aria-selected", "true");

  await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
  expect(options()[2]).toHaveAttribute("aria-selected", "true"); // stops at the last one
  await user.keyboard("{ArrowUp}");
  expect(options()[1]).toHaveAttribute("aria-selected", "true");
  await user.keyboard("{ArrowUp}{ArrowUp}");
  expect(options()[0]).toHaveAttribute("aria-selected", "true"); // stops at the first one

  await user.keyboard("{ArrowDown}{Enter}");
  expect(router.state.location.pathname).toBe("/contacts/3");
});

test("hovering a result highlights it", async () => {
  const { user } = await start();
  await user.type(box(), "harbor");
  await user.hover(await within(results()).findByRole("button", { name: /Dana Lee/ }));
  expect(options()[1]).toHaveAttribute("aria-selected", "true");
});

test("Escape clears the search", async () => {
  const { user } = await start();
  await user.type(box(), "harbor");
  await within(results()).findByText("Harbor rollout");
  await user.keyboard("{Escape}");
  expect(box()).toHaveValue("");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});

test("Enter with nothing to open stays put", async () => {
  const { user, router } = await start();
  await user.type(box(), "zebra{Enter}");
  expect(router.state.location.pathname).toBe("/no-such-page");
});

test("keys do nothing while the results are hidden", async () => {
  const { user } = await start();
  await user.click(box());
  await user.keyboard("{ArrowDown}{Enter}");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});

test("results hide when focus leaves the search and come back on return", async () => {
  const { user } = await start();
  await user.type(box(), "harbor");
  await within(results()).findByText("Harbor rollout");

  await user.click(screen.getByText("This page doesn't exist."));
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

  await user.click(box());
  expect(results()).toBeInTheDocument();
});

test("the clear button empties the search", async () => {
  const { user } = await start();
  await user.type(box(), "harbor");
  await user.click(screen.getByRole("button", { name: "Clear search" }));
  expect(box()).toHaveValue("");
});

test("shows at most eight results", async () => {
  const user = userEvent.setup();
  fakeApi({
    "GET /api/deals": Array.from({ length: 12 }, (_, i) => aDeal({ id: i + 1, name: `Fleet deal ${i + 1}` })),
    "GET /api/contacts": [],
    "GET /api/organizations": [],
  });
  await renderApp("/no-such-page");
  await user.type(box(), "fleet");
  await within(results()).findByText("Fleet deal 1");
  expect(options()).toHaveLength(8);
});

test("before the records arrive, the search finds nothing rather than failing", async () => {
  const user = userEvent.setup();
  const never = () => new Promise(() => {});
  fakeApi({ "GET /api/deals": never, "GET /api/contacts": never, "GET /api/organizations": never });
  await renderApp("/no-such-page");
  await user.type(box(), "harbor");
  expect(within(results()).getByText('Nothing matches "harbor".')).toBeInTheDocument();
});
