import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Tests find things the way a user does (role, label, text) or by a test id, never by the app's own styling
// classes: those change whenever the look changes, and a test tied to them breaks or, worse, measures the wrong
// thing. Classes a library draws (Recharts' SVG, Lucide's icons) have no other hook, so they are allowed.

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../../..");
const LIBRARY_CLASS = /^(recharts|lucide)-/;

function testFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : testFiles(full);
    return /\.(test|spec)\.tsx?$|^helpers\.ts$|^fixtures\.ts$/.test(entry.name) ? [full] : [];
  });
}

const files = [...testFiles(path.join(repo, "frontend/src")), ...testFiles(path.join(repo, "e2e"))].map((file) => ({
  name: path.relative(repo, file).replaceAll("\\", "/"),
  text: readFileSync(file, "utf8"),
}));

/** The class names a CSS selector picks by, leaving out attribute values and template placeholders. */
function selectorClasses(selector: string) {
  const bare = selector.replace(/\$\{[^}]*\}/g, "").replace(/\[[^\]]*\]/g, "");
  return [...bare.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map((m) => m[1]);
}

/** Every "file: class" where a test selects by, or checks for, one of the app's own classes. */
function ownClassesUsed() {
  const call = /\b(locator|querySelector|querySelectorAll|closest)\(\s*(["'`])(.*?)\2/g;
  const hasClass = /\btoHaveClass\(\s*(["'`])(.*?)\1/g;
  return files.flatMap(({ name, text }) => {
    const fromSelectors = [...text.matchAll(call)].flatMap((m) => selectorClasses(m[3]));
    const fromChecks = [...text.matchAll(hasClass)].flatMap((m) => m[2].split(/\s+/));
    return [...fromSelectors, ...fromChecks].filter((c) => c && !LIBRARY_CLASS.test(c)).map((c) => `${name}: ${c}`);
  });
}

test("finds the unit and end-to-end test files", () => {
  const names = files.map((f) => f.name);
  expect(names).toContain("frontend/src/app/shell.test.tsx");
  expect(names).toContain("e2e/navigation.spec.ts");
});

test("reads the classes out of a selector", () => {
  expect(selectorClasses("li > span.truncate")).toEqual(["truncate"]);
  expect(selectorClasses('.recharts-pie-sector path[name="Health.care"]')).toEqual(["recharts-pie-sector"]);
  expect(selectorClasses('main > :not(header) a[href="/a.b"]')).toEqual([]);
});

test("no test selects by the app's own styling classes; use a role, label, text or test id", () => {
  expect(ownClassesUsed()).toEqual([]);
});
