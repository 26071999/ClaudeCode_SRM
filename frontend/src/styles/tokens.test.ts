import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Checks the colour tokens in app.css (spec "Colour tokens"): every role has a dark value, light values are the
// colours they replaced (so light mode is unchanged), and text meets its contrast floor in both modes.

const css = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "app.css"), "utf8");

/** The `--name: value;` declarations inside the first block that starts with `opener`. */
function declarations(opener: string): Record<string, string> {
  const start = css.indexOf(opener);
  if (start < 0) throw new Error(`no block ${opener}`);
  const body = css.slice(start + opener.length, css.indexOf("\n}", start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

const theme = declarations("@theme {");
const lightRuntime = declarations(":root {");
const light = { ...theme, ...lightRuntime };
const dark = { ...theme, ...lightRuntime, ...declarations('[data-theme="dark"] {') };
const darkOnly = declarations('[data-theme="dark"] {');

type Rgb = [number, number, number];

function rgb(hex: string): Rgb {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`not a 6-digit hex colour: ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance([r, g, b]: Rgb) {
  const lin = (c: number) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast ratio of two colours. */
function contrast(a: Rgb, b: Rgb) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** A colour at `alpha` over a background, like a pill's 18% tint. */
const over = (fg: Rgb, alpha: number, bg: Rgb): Rgb => fg.map((c, i) => c * alpha + bg[i] * (1 - alpha)) as Rgb;

const color = (tokens: Record<string, string>, name: string) => rgb(tokens[`color-${name}`]);

const ROLE_COLOURS = [
  "page",
  "panel",
  "ink",
  "ink-muted",
  "line",
  "sea-green-ink",
  "marigold-ink",
  "cerulean-ink",
  "raspberry-ink",
  "danger",
  "stage-won",
  "stage-lost",
  "chart-other",
  "scrim",
];
const ELEVATIONS = ["panel", "card", "lift", "drawer", "toast", "drag"];
const TEXT_INKS = ["ink", "ink-muted", "sea-green-ink", "marigold-ink", "cerulean-ink", "raspberry-ink"];
const STAGE_COLOURS = ["sea-green", "marigold", "coral", "cerulean", "stage-won", "stage-lost"];

test("every role token has a dark value", () => {
  for (const name of ROLE_COLOURS) expect(darkOnly, name).toHaveProperty(`color-${name}`);
  for (const name of ELEVATIONS) expect(darkOnly, name).toHaveProperty(`elevation-${name}`);
  expect(css).toMatch(/\[data-theme="dark"\] \{\s*color-scheme: dark;/);
});

test("theme shadows read the runtime elevation, so they can change with the mode", () => {
  for (const name of ELEVATIONS) expect(theme[`shadow-${name}`]).toBe(`var(--elevation-${name})`);
});

test("light values equal the colours they replaced, so light mode is unchanged", () => {
  expect(light["color-ink"]).toBe(light["color-midnight"]);
  expect(light["color-ink-muted"]).toBe(light["color-slate"]);
  expect(light["color-line"]).toBe(light["color-sea-mist"]);
  expect(light["color-danger"]).toBe(light["color-raspberry-ink"]);
  expect(light["color-stage-won"]).toBe(light["color-midnight"]);
  expect(light["color-stage-lost"]).toBe(light["color-slate"]);
  expect(light["color-chart-other"]).toBe(light["color-sea-mist"]);
  expect(light["color-scrim"]).toBe("rgb(7 59 76 / 35%)");
  expect(light["elevation-panel"]).toBe("0 1px 2px rgb(7 59 76 / 6%), 0 8px 24px rgb(7 59 76 / 6%)");
  expect(light["elevation-card"]).toBe("0 1px 2px rgb(7 59 76 / 7%)");
  expect(light["elevation-drag"]).toBe("0 12px 28px rgb(7 59 76 / 18%)");
});

test("dark surfaces follow the brand skill", () => {
  expect(dark["color-page"]).toBe("#04232e");
  expect(dark["color-panel"]).toBe("#000000");
});

test("dark text is 7:1 or better on black panels and the page", () => {
  for (const ink of TEXT_INKS) {
    for (const bg of ["panel", "page"]) {
      expect(contrast(color(dark, ink), color(dark, bg)), `${ink} on ${bg}`).toBeGreaterThanOrEqual(7);
    }
  }
});

test("dark body text is at least 4.5:1 on every 18% stage tint over black", () => {
  const black = color(dark, "panel");
  for (const stage of STAGE_COLOURS) {
    const tint = over(color(dark, stage), 0.18, black);
    for (const ink of ["ink", "ink-muted"]) {
      expect(contrast(color(dark, ink), tint), `${ink} on ${stage}/18`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("light text keeps its contrast: the -ink shades are 4.6:1 or better on white and the page", () => {
  for (const ink of TEXT_INKS) {
    for (const bg of ["panel", "page"]) {
      expect(contrast(color(light, ink), color(light, bg)), `${ink} on ${bg}`).toBeGreaterThanOrEqual(4.6);
    }
  }
});

test("labels on brand fills are readable in both modes", () => {
  for (const tokens of [light, dark]) {
    expect(contrast(color(tokens, "white"), color(tokens, "danger"))).toBeGreaterThanOrEqual(4.5);
    for (const fill of ["sea-green", "marigold", "coral"]) {
      expect(contrast(color(tokens, "midnight"), color(tokens, fill)), fill).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("dark stage colours and the pie's Other are at least 3:1 on black", () => {
  const black = color(dark, "panel");
  for (const mark of [...STAGE_COLOURS, "chart-other"]) {
    expect(contrast(color(dark, mark), black), mark).toBeGreaterThanOrEqual(3);
  }
});
