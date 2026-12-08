import { useState } from "react";

// Light and dark mode (R8.5). The mode is data-theme="dark" on <html>, or no attribute for light, and the choice is
// saved in localStorage. The inline script in index.html applies the saved mode before the first paint, using the
// same key and the same rule (only the exact value "dark" turns dark mode on).

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "accountable-theme";

/** The saved mode; light when nothing is saved, the value is unknown, or the browser won't let us read it. */
export function readTheme(): Theme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(theme: Theme) {
  if (theme === "dark") document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
}

/** Remembers the mode. A browser that won't save just means the choice lasts until the page closes. */
export function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Nothing to do: the mode still applies to this page.
  }
}

/** The current mode and a toggle that applies and saves the other one. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(readTheme);
  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    saveTheme(next);
    setTheme(next);
  };
  return { theme, toggle };
}
