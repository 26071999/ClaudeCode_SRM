// Decides whether the branch has changed since the last review, for the Stop hook.
// It fingerprints every file that differs from the branch's merge-base with master (committed, uncommitted and
// untracked), compares that with the fingerprint saved at the last review request, and returns the message that
// asks Claude to run the `reviewer` (and, for frontend changes, the `ui-check`) subagent. Returns null when there
// is nothing new to review.
// The fingerprint lives inside .git/, so it is never committed and needs no .gitignore entry.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE_BRANCH = "master";
const UI_PATHS = [/^frontend\/src\//, /^frontend\/index\.html$/];
const TEST_FILE = /\.test\.tsx?$|\/test\//;

function git(repoRoot, args, input) {
  const result = spawnSync("git", args, { cwd: repoRoot, encoding: "utf8", input, maxBuffer: 64 * 1024 * 1024 });
  return result.status === 0 ? result.stdout.trim() : null;
}

const lines = (text) => (text ? text.split("\n").filter(Boolean) : []);

/** path -> content hash for every file that differs from the merge-base ("deleted" when it is gone). */
function changedFiles(repoRoot, base) {
  const paths = [
    ...new Set([
      ...lines(git(repoRoot, ["diff", "--name-only", base])),
      ...lines(git(repoRoot, ["ls-files", "--others", "--exclude-standard"])),
    ]),
  ].sort();
  const present = paths.filter((path) => existsSync(join(repoRoot, path)));
  const hashes = lines(git(repoRoot, ["hash-object", "--stdin-paths"], present.join("\n")));
  const files = Object.fromEntries(paths.map((path) => [path, "deleted"]));
  present.forEach((path, i) => (files[path] = hashes[i]));
  return files;
}

function readStamp(stampPath) {
  try {
    return JSON.parse(readFileSync(stampPath, "utf8"));
  } catch {
    return { files: {} };
  }
}

function buildReason(newPaths, needsUiCheck) {
  const shown = newPaths.slice(0, 30).join(", ") + (newPaths.length > 30 ? ", ..." : "");
  const steps = [
    "The branch has changed since the last review. Before you stop:",
    "1. Run the `reviewer` subagent on this branch.",
  ];
  if (needsUiCheck) {
    steps.push(
      "2. Frontend files changed, so also run the `ui-check` subagent. It needs the app on http://127.0.0.1:5173: " +
        "if it isn't answering, start `npm run dev` in the background first. Run both subagents in parallel.",
    );
  }
  steps.push(
    `${needsUiCheck ? 3 : 2}. Give the user a short summary of the findings by severity. Don't fix anything unless the user asks.`,
    `Changed since the last review: ${shown}`,
  );
  return steps.join("\n");
}

/** Returns the block reason when the branch needs a review, else null. Saves the new fingerprint when it asks. */
export function reviewRequest(repoRoot) {
  const branch = git(repoRoot, ["branch", "--show-current"]);
  if (!branch || branch === BASE_BRANCH) return null;
  const base = git(repoRoot, ["merge-base", "HEAD", BASE_BRANCH]);
  const stampPath = git(repoRoot, ["rev-parse", "--path-format=absolute", "--git-path", "claude-review-stamp.json"]);
  if (!base || !stampPath) return null;

  const files = changedFiles(repoRoot, base);
  const last = readStamp(stampPath);
  const lastFiles = last.branch === branch ? last.files : {};
  const newPaths = Object.keys(files).filter((path) => lastFiles[path] !== files[path]);
  if (newPaths.length === 0) return null;

  writeFileSync(stampPath, JSON.stringify({ branch, files }, null, 2));
  const needsUiCheck = newPaths.some((path) => UI_PATHS.some((re) => re.test(path)) && !TEST_FILE.test(path));
  return buildReason(newPaths, needsUiCheck);
}
