import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TipProvider } from "../components/ui/Tip";
import { THEME_STORAGE_KEY } from "../lib/theme";
import { fakeApi } from "../test/fakeApi";
import { renderApp } from "../test/render";
import { anOrganization } from "../test/samples";
import { ThemeToggle } from "./ThemeToggle";
// Load the whole app while collecting tests, so the first test is not slowed by the import.
import "./routes";

const html = () => document.documentElement;
const saved = () => localStorage.getItem(THEME_STORAGE_KEY);
const toggle = () => screen.getByRole("button", { name: /^Switch to (dark|light) mode$/ });
const icon = () => toggle().querySelector("svg");

function renderToggle() {
  render(
    <TipProvider>
      <ThemeToggle />
    </TipProvider>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  html().removeAttribute("data-theme");
});

test("in light mode it offers dark mode, with the moon", () => {
  renderToggle();
  expect(toggle()).toHaveAccessibleName("Switch to dark mode");
  expect(toggle()).toHaveAttribute("aria-pressed", "false");
  expect(icon()).toHaveClass("lucide-moon");
});

test("a click turns dark mode on and saves it, and a second click goes back to light", async () => {
  const user = userEvent.setup();
  renderToggle();

  await user.click(toggle());
  expect(html()).toHaveAttribute("data-theme", "dark");
  expect(saved()).toBe("dark");
  expect(toggle()).toHaveAccessibleName("Switch to light mode");
  expect(toggle()).toHaveAttribute("aria-pressed", "true");
  expect(icon()).toHaveClass("lucide-sun");

  await user.click(toggle());
  expect(html()).not.toHaveAttribute("data-theme");
  expect(saved()).toBe("light");
  expect(toggle()).toHaveAccessibleName("Switch to dark mode");
  expect(toggle()).toHaveAttribute("aria-pressed", "false");
});

test("it starts from the saved mode", () => {
  localStorage.setItem(THEME_STORAGE_KEY, "dark");
  renderToggle();
  expect(toggle()).toHaveAccessibleName("Switch to light mode");
  expect(toggle()).toHaveAttribute("aria-pressed", "true");
});

test("it works with Enter and Space", async () => {
  const user = userEvent.setup();
  renderToggle();
  await user.tab();
  expect(toggle()).toHaveFocus();

  await user.keyboard("{Enter}");
  expect(html()).toHaveAttribute("data-theme", "dark");
  await user.keyboard(" ");
  expect(html()).not.toHaveAttribute("data-theme");
});

test("it still switches when the browser won't save", async () => {
  const user = userEvent.setup();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("blocked", "QuotaExceededError");
  });
  renderToggle();

  await user.click(toggle());
  expect(html()).toHaveAttribute("data-theme", "dark");
  expect(toggle()).toHaveAccessibleName("Switch to light mode");
});

test.each(["/", "/organizations", "/organizations/1"])("the top bar on %s has the toggle", async (url) => {
  const harbor = anOrganization();
  fakeApi({ "GET /api/organizations": [harbor], "GET /api/organizations/:id": { ...harbor, contacts: [], deals: [] } });
  await renderApp(url);
  const topBar = screen.getByRole("navigation", { name: "Breadcrumb" }).parentElement!;
  expect(within(topBar).getByRole("button", { name: "Switch to dark mode" })).toBeInTheDocument();
});
