// Runs every code check, even when an earlier one fails, then prints a summary.
// Exits with 1 if any check failed, so `npm run check` fails too.
// `--quick` leaves out the end-to-end tests.
import { spawnSync } from "node:child_process";

const quick = process.argv.includes("--quick");

const checks = [
  ["Prettier", "npm run format:check:web"],
  ["ESLint", "npm run lint:web"],
  ["tsc", "npm run typecheck -w frontend"],
  ["ruff format", "uv run ruff format --check"],
  ["ruff check", "uv run ruff check"],
  ["ty", "uv run ty check"],
  ["gitleaks", "npm run secrets"],
  // The unit and API suites fail below 80% coverage.
  ...(quick
    ? [
        ["Unit tests (Vitest)", "npm run test:unit"],
        ["API tests (pytest)", "npm run test:api"],
      ]
    : [["All tests (npm test)", "npm test"]]),
];

const results = checks.map(([name, command]) => {
  console.log(`\n=== ${name}: ${command} ===\n`);
  const started = Date.now();
  const { status } = spawnSync(command, { stdio: "inherit", shell: true });
  return { name, ok: status === 0, seconds: ((Date.now() - started) / 1000).toFixed(1) };
});

console.log("\n=== Summary ===");
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}  (${r.seconds}s)`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} check(s) failed.` : "\nAll checks passed.");
process.exit(failed ? 1 : 0);
