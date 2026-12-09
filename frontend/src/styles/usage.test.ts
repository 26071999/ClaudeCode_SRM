import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Guards the "colours live in one place" rule (spec concern 18): components ask for a role token,
// app.css says what it is in each mode. These checks catch a colour that would not follow the mode.

const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "test" ? [] : sourceFiles(full);
    return /\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

const sources = sourceFiles(srcDir).map((file) => ({
  name: path.relative(srcDir, file).replaceAll("\\", "/"),
  text: readFileSync(file, "utf8"),
}));

/** Files whose text matches the pattern, by path under src/. */
const filesMatching = (pattern: RegExp) => sources.filter((f) => pattern.test(f.text)).map((f) => f.name);

// The Midnight surfaces (sidebar, summary band, toasts and tooltips) stay Midnight in both modes.
const MIDNIGHT_SURFACES = [
  "app/Layout.tsx",
  "app/Sidebar.tsx",
  "components/ui/Tip.tsx",
  "features/dashboard/ChartTooltip.tsx",
  "features/dashboard/SummaryBand.tsx",
];

test("finds the source files", () => {
  expect(sources.length).toBeGreaterThan(50);
  expect(sources.map((f) => f.name)).toContain("app/TopBar.tsx");
});

test("no dark: variants; the mode comes from the tokens", () => {
  expect(filesMatching(/(^|[\s"'`])dark:/m)).toEqual([]);
});

test("no hex, rgb or hsl colours outside app.css", () => {
  // A 3-digit hex needs a colour-like context, so route hashes such as "#add" don't count.
  expect(filesMatching(/(?<![\w/"'`])#[0-9a-f]{3}\b|#[0-9a-f]{6}([0-9a-f]{2})?\b/i)).toEqual([]);
  expect(filesMatching(/\b(rgba?|hsla?|oklch|oklab)\(/)).toEqual([]);
});

test("no CSS colour names inside arbitrary values; use var(--color-...)", () => {
  // e.g. color-mix(in_srgb,var(--color-sea-green)_45%,white) skips the tokens, as hex would.
  expect(filesMatching(/[_,(](white|black)[_,)\]]/i)).toEqual([]);
});

test("body and secondary text use ink and ink-muted, not Midnight and Slate", () => {
  expect(filesMatching(/\btext-slate\b/)).toEqual([]);
  expect(filesMatching(/var\(--color-(slate|midnight|sea-mist)\)/)).toEqual([]);
  // Midnight text is kept only on brand fills (Sea Green buttons, the checked box, the sidebar mark, the toast action).
  expect(filesMatching(/\btext-midnight\b/)).toEqual([
    "app/Layout.tsx",
    "app/Sidebar.tsx",
    "components/ui/Button.tsx",
    "components/ui/Checkbox.tsx",
  ]);
});

test("Midnight and Sea Mist fills appear only on the Midnight surfaces", () => {
  expect(filesMatching(/\bbg-midnight\b/)).toEqual(MIDNIGHT_SURFACES);
  expect(filesMatching(/\b(text|bg)-sea-mist\b/).every((f) => MIDNIGHT_SURFACES.includes(f))).toBe(true);
});

test("fills that have a role token use it", () => {
  expect(filesMatching(/\bbg-raspberry-ink\b/)).toEqual([]);
  expect(filesMatching(/\bbg-slate\b/)).toEqual([]);
});
