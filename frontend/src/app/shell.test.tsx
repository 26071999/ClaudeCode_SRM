// The app shell around every page: the sidebar (R8.6), the top bar, the not-found route and "Add deal".
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeApi } from "../test/fakeApi";
import { renderApp } from "../test/render";
// Load the whole app while collecting tests, so the first test is not slowed by the import.
import "./routes";
import { SIDEBAR_STORAGE_KEY } from "../lib/sidebar";
import { anOrganization } from "../test/samples";

const harbor = anOrganization();
const harborDetail = { ...harbor, contacts: [], deals: [] };

const sidebar = () => screen.getByRole("navigation", { name: "Main" });
const topBar = () => document.querySelector<HTMLElement>("main > header")!;
const noBreadcrumb = () => expect(screen.queryByRole("navigation", { name: /breadcrumb/i })).not.toBeInTheDocument();

test("the sidebar marks the current section and moves between sections", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations": [harbor], "GET /api/contacts": [] });
  await renderApp("/organizations");

  expect(within(sidebar()).getByRole("link", { name: "Organizations" })).toHaveAttribute("aria-current", "page");
  expect(within(sidebar()).getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");

  await user.click(within(sidebar()).getByRole("link", { name: "Contacts" }));
  expect(within(sidebar()).getByRole("link", { name: "Contacts" })).toHaveAttribute("aria-current", "page");
  expect(await screen.findByRole("heading", { name: /Contacts/ })).toBeInTheDocument();
});

test.each(["/", "/organizations", "/organizations/1", "/no-such-page"])("%s has no breadcrumb", async (url) => {
  fakeApi({ "GET /api/organizations": [harbor], "GET /api/organizations/:id": harborDetail });
  await renderApp(url);
  noBreadcrumb();
  expect(screen.queryByText(/Accountable \//)).not.toBeInTheDocument();
});

test("a record page names itself in its heading and the browser tab", async () => {
  fakeApi({ "GET /api/organizations/:id": harborDetail });
  await renderApp("/organizations/1");

  expect(await screen.findByRole("heading", { name: "Harbor Health" })).toBeInTheDocument();
  expect(document.title).toBe("Harbor Health · Accountable");
});

test("leaving a record page puts the plain title back", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations/:id": harborDetail, "GET /api/deals": [] });
  await renderApp("/organizations/1");
  await screen.findByRole("heading", { name: "Harbor Health" });

  await user.click(within(sidebar()).getByRole("link", { name: "Deals" }));
  expect(document.title).toBe("Accountable");
});

test("an unknown address shows the not-found page with a way home", async () => {
  await renderApp("/no-such-page");
  expect(screen.getByText("This page doesn't exist.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Go to the dashboard" })).toHaveAttribute("href", "/");
});

test("the top bar's Add deal opens the deal drawer from any page", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations": [harbor], "GET /api/contacts": [] });
  await renderApp("/organizations");

  await user.click(within(topBar()).getByRole("button", { name: "Add deal" }));
  expect(await screen.findByRole("dialog", { name: "Add deal" })).toBeInTheDocument();
});

test("the home mark leads to the dashboard", async () => {
  const user = userEvent.setup();
  fakeApi({ "GET /api/organizations": [harbor] });
  const { router } = await renderApp("/organizations");
  await user.click(screen.getByRole("link", { name: "Accountable home" }));
  expect(router.state.location.pathname).toBe("/");
  expect(within(sidebar()).getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
});

describe("sidebar", () => {
  const SECTIONS = [
    ["Dashboard", "/"],
    ["Pipeline", "/pipeline"],
    ["Deals", "/deals"],
    ["Contacts", "/contacts"],
    ["Organizations", "/organizations"],
  ];
  const toggle = () => within(sidebar()).getByRole("button", { name: /sidebar/ });

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  test("links to all five sections by their full names", async () => {
    fakeApi({ "GET /api/organizations": [harbor] });
    await renderApp("/organizations");
    for (const [name, href] of SECTIONS) {
      expect(within(sidebar()).getByRole("link", { name })).toHaveAttribute("href", href);
    }
  });

  test("a record page marks its section as current", async () => {
    fakeApi({ "GET /api/organizations/:id": harborDetail });
    await renderApp("/organizations/1");
    expect(within(sidebar()).getByRole("link", { name: "Organizations" })).toHaveAttribute("aria-current", "page");
    const current = within(sidebar())
      .getAllByRole("link")
      .filter((l) => l.getAttribute("aria-current") === "page");
    expect(current).toHaveLength(1);
  });

  test("starts expanded, with the names on screen and a Collapse toggle", async () => {
    fakeApi({ "GET /api/organizations": [harbor] });
    await renderApp("/organizations");
    expect(sidebar()).toHaveAttribute("data-state", "expanded");
    expect(within(sidebar()).getByText("Accountable")).toBeInTheDocument();
    expect(within(sidebar()).getByText("Pipeline")).toBeInTheDocument();
    expect(toggle()).toHaveAccessibleName("Collapse sidebar");
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
  });

  test("the toggle collapses it, saves that, and expands it again", async () => {
    const user = userEvent.setup();
    fakeApi({ "GET /api/organizations": [harbor] });
    await renderApp("/organizations");

    await user.click(toggle());
    expect(sidebar()).toHaveAttribute("data-state", "collapsed");
    expect(toggle()).toHaveAccessibleName("Expand sidebar");
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe("collapsed");

    await user.click(toggle());
    expect(sidebar()).toHaveAttribute("data-state", "expanded");
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe("expanded");
  });

  test("opens collapsed when that was saved", async () => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, "collapsed");
    fakeApi({ "GET /api/organizations": [harbor] });
    await renderApp("/organizations");
    expect(sidebar()).toHaveAttribute("data-state", "collapsed");
    expect(toggle()).toHaveAccessibleName("Expand sidebar");
  });

  test("collapsed, a link shows its name as a tooltip on hover and on keyboard focus", async () => {
    const user = userEvent.setup();
    localStorage.setItem(SIDEBAR_STORAGE_KEY, "collapsed");
    fakeApi({ "GET /api/organizations": [harbor] });
    await renderApp("/organizations");

    await user.hover(within(sidebar()).getByRole("link", { name: "Pipeline" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Pipeline");
    await user.unhover(within(sidebar()).getByRole("link", { name: "Pipeline" }));

    await user.keyboard("{Escape}");
    within(sidebar()).getByRole("link", { name: "Deals" }).focus();
    expect(await screen.findByRole("tooltip", { name: "Deals" })).toBeInTheDocument();
  });

  test("expanded, the links have no tooltip", async () => {
    const user = userEvent.setup();
    fakeApi({ "GET /api/organizations": [harbor] });
    await renderApp("/organizations");
    await user.hover(within(sidebar()).getByRole("link", { name: "Pipeline" }));
    await new Promise((r) => setTimeout(r, 400));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  test("collapsed, the links keep their full names and still navigate", async () => {
    const user = userEvent.setup();
    localStorage.setItem(SIDEBAR_STORAGE_KEY, "collapsed");
    fakeApi({ "GET /api/organizations": [harbor], "GET /api/contacts": [] });
    const { router } = await renderApp("/organizations");
    await user.click(within(sidebar()).getByRole("link", { name: "Contacts" }));
    expect(router.state.location.pathname).toBe("/contacts");
    expect(within(sidebar()).getByRole("link", { name: "Contacts" })).toHaveAttribute("aria-current", "page");
  });
});
