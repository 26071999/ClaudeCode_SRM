# Improve the harness

Run this at Deploy, after the review fixes and before the merge. It changes the harness (AGENTS.md, docs/REVIEW.md, the checks, this file), not the product. Product code changes only where a new check needs it, and then without changing what the app does or looks like.

1. Look at what went wrong on this change. Sources: the review's findings, nits included; what the person corrected; what the checks and hooks caught, including a hook that failed; and the "bug found" or "found on the way" notes in this change's rows in `docs/STATUS.md`.
   If the review fixes aren't in yet, say so in the STATUS row. Don't add a check that would fail until a fix lands: name it in the row so it comes with the fix.
2. For a mistake that has happened twice, in this change or in an earlier one in STATUS.md's log, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. Twice means the same kind of mistake, even in two files at once. If a tool can catch it, add it to the checks instead, and prove the new check fails on the old code before it passes on the new. If an earlier pass only suggested something and the mistake came back, a suggestion wasn't enough: make it a check or a rule this time.
3. Remove anything out of date. Places that often go stale: the "Current stage" lines in STATUS.md, AGENTS.md's descriptions of the checks and hooks, and anything that states git state.
4. Add a row to STATUS.md's log: what went wrong, what became a rule or a check, what was suggested to the person, what was removed.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.
