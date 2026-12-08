// Claude Code "Stop" hook: when Claude finishes a turn, run `npm run check:quick`.
// On failure it blocks the stop once and hands the failure back to Claude to fix.
// If Claude is already continuing because of this hook (stop_hook_active), it lets Claude stop,
// so it can never loop forever.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const MAX_CHARS = 6000;

/** The hook's JSON payload arrives on stdin. */
function readPayload() {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return {};
  }
}

const stripColours = (text) => text.replace(/\x1b\[[0-9;]*m/g, "");

if (readPayload().stop_hook_active) process.exit(0);

// Run from the repo root: the session's shell may have moved into a workspace (e.g. frontend/), where the script
// doesn't exist.
const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const result = spawnSync("npm run check:quick", {
  cwd: repoRoot,
  shell: true,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
if (result.status === 0) process.exit(0);

const output = stripColours(`${result.stdout ?? ""}${result.stderr ?? ""}`);
const tail = output.length > MAX_CHARS ? `...\n${output.slice(-MAX_CHARS)}` : output;
const reason =
  "`npm run check:quick` failed after this turn. Find the root cause and fix it without weakening any rule, " +
  "then run `npm run check:quick` again. Output (last part):\n\n" +
  tail;
process.stdout.write(JSON.stringify({ decision: "block", reason }));
