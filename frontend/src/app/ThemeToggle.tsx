import { Moon, Sun } from "lucide-react";
import { Tip } from "../components/ui/Tip";
import { useTheme } from "../lib/theme";

/** The top-bar light/dark switch (R8.5). Its label says what a click will do. */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  const Icon = dark ? Sun : Moon;
  return (
    <Tip label={label}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={dark}
        onClick={toggle}
        className="grid size-[38px] flex-none place-items-center rounded-full bg-panel text-ink shadow-panel transition hover:text-sea-green-ink"
      >
        <Icon size={17} strokeWidth={2} aria-hidden />
      </button>
    </Tip>
  );
}
