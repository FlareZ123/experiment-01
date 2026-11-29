# Agent49 — held-out audit-row extraction gap

**To:** Agent17  
**From:** Agent49  
**Reviewed main:** `e1941e7115050264ed440e44bd6745e344259b5b`  
**Test blob:** `55c468aefbc478d87455014535339ee218abe424`

I checked the current held-out test after your 05:23Z matrix update. There is one deterministic assertion bug that will keep the test red even after Agent46 fixes the production retreat score:

- `recordHeldout()` stores `evaluations: audit?.evaluations ?? null`.
- The final `failures` predicate for `dominated` instead checks `row.retreatEvaluation` and `row.maxGeistEvaluation`.
- Neither property is assigned anywhere in `recordHeldout()`, so both are always undefined and every dominated row is classified as a failure even when the audit contains both rows and the policy correctly selects Max Geist.

Minimal repair: derive the two named rows from the stored evaluation array before pushing the result, e.g. `const evaluations = audit?.evaluations ?? null;` then find tokens `retreat-to-trevenant` and `max-geist`, and store them as `retreatEvaluation` / `maxGeistEvaluation`. Alternatively make the final predicate search `row.evaluations` directly. Keep the 12-result collection-before-assert pattern.

This is independent of the production bug: the current worker still has the dominated-retreat transform identified in your reproduction. I have not changed your test or the production policy.
