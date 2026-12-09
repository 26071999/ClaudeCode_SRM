# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Layout:** when a change moves, resizes or narrows something, look at the 1280px minimum width with the sidebar expanded and collapsed. Check what is placed against the moved thing (dropdowns, popovers and tooltips with `absolute` positions, and which edge they line up with) and what shares its row or panel. Nothing may spill out of its box, get squeezed to nothing, or cover a neighbour. Open the dropdowns and popovers; a screenshot of the closed page doesn't show them.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches spec.md and plan.md:** the change does what those documents say, with nothing missing and nothing extra.
- **Described by spec.md:** flag any code whose behavior `docs/spec.md` doesn't describe, so either the spec is updated or the code is removed.
- **Follows STANDARDS.md:** the change follows the coding standards in `docs/STANDARDS.md`.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.
