import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyTheme, readTheme, saveTheme, THEME_STORAGE_KEY } from "./theme";

const html = () => document.documentElement;

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  html().removeAttribute("data-theme");
});

const storageThrows = (method: "getItem" | "setItem") =>
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new DOMException("blocked", "SecurityError");
  });

test("the key is the one the spec names", () => {
  expect(THEME_STORAGE_KEY).toBe("accountable-theme");
});

test("readTheme is light when nothing is saved", () => {
  expect(readTheme()).toBe("light");
});

test("readTheme returns the saved mode", () => {
  localStorage.setItem(THEME_STORAGE_KEY, "dark");
  expect(readTheme()).toBe("dark");
  localStorage.setItem(THEME_STORAGE_KEY, "light");
  expect(readTheme()).toBe("light");
});

test.each(["blue", "", "DARK", " dark"])("readTheme is light for the unknown value %j", (value) => {
  localStorage.setItem(THEME_STORAGE_KEY, value);
  expect(readTheme()).toBe("light");
});

test("readTheme is light when the browser won't read storage", () => {
  storageThrows("getItem");
  expect(readTheme()).toBe("light");
});

test("applyTheme sets and removes data-theme on <html>", () => {
  applyTheme("dark");
  expect(html()).toHaveAttribute("data-theme", "dark");
  applyTheme("light");
  expect(html()).not.toHaveAttribute("data-theme");
});

test("saveTheme writes the key, and doesn't throw when the browser won't save", () => {
  saveTheme("dark");
  expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  storageThrows("setItem");
  expect(() => saveTheme("light")).not.toThrow();
});

describe("the inline start-up script in index.html", () => {
  // Run the real script, so it and theme.ts can't drift apart (plan, Risk 6).
  const indexHtml = readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "index.html"),
    "utf8",
  );
  const inline = /<script>([\s\S]*?)<\/script>/.exec(indexHtml)?.[1] ?? "";
  const runStartupScript = () => new Function(inline)();

  test("is in <head>, before the app's own script", () => {
    expect(inline).toContain(THEME_STORAGE_KEY);
    expect(indexHtml.indexOf(inline)).toBeLessThan(indexHtml.indexOf("</head>"));
    expect(indexHtml.indexOf(inline)).toBeLessThan(indexHtml.indexOf("/src/main.tsx"));
  });

  test.each([
    ["dark", true],
    ["light", false],
    ["DARK", false],
    ["blue", false],
    [null, false],
  ])("for the saved value %j, turns dark mode on: %s", (value, dark) => {
    if (value !== null) localStorage.setItem(THEME_STORAGE_KEY, value);
    runStartupScript();
    expect(html().getAttribute("data-theme")).toBe(dark ? "dark" : null);
    expect(readTheme()).toBe(dark ? "dark" : "light");
  });

  test("opens in light mode when storage is blocked", () => {
    storageThrows("getItem");
    expect(runStartupScript).not.toThrow();
    expect(html()).not.toHaveAttribute("data-theme");
  });
});
