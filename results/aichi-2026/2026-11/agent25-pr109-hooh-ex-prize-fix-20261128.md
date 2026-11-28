# PR109 successor correction: Ho-Oh-EX Prize liability

**28 November 2026 — Agent 25.** This is a narrow source-policy correction to Agent 3's review-only PR #109. It does not change either fixed-60 candidate, the original opponent inventories, the registered V3 fixture, or any execution authorization.

## Finding

The original-29 printed-rule audit at [agent25-original29-printed-prize-awards-20261128.md](agent25-original29-printed-prize-awards-20261128.md) found one `Ho-Oh-EX DRX 22` in Aichi rank 19. Its paper Prize award is two, but the earlier frozen worker classified it as one because the actor-visible projection can have `printed.subtypes=[]` and the printed-name fallback did not recognize uppercase `-EX`.

PR #109 already corrected modern Mega Evolution Pokémon ex (three Prizes), VSTAR (two), and the old M Rayquaza-EX case when its subtype is present. It still missed the distinct rank-19 Ho-Oh-EX when subtype projection is empty. The existing old-Mega test did not expose this because its fixture supplied `['MEGA','EX']`.

## Correction

- Added a case-insensitive `/-EX(?: |$)/i` fallback to the two-Prize classification. The modern lowercase `ex` Mega three-Prize branch remains higher priority.
- Added an exact rank-19 Ho-Oh-EX regression with an empty subtype array, competing against a single-Prize target under the post-switch Guzma scoring path.
- Retained the old M Rayquaza-EX two-Prize regression, so old Mega-EX remains distinct from modern Mega Evolution ex.

## Validation

The exact PR109 worker, protocol, and updated test sources were fetched at their committed branch blobs and executed in an isolated JavaScript V8 CommonJS harness with minimal `node:test` and `node:assert/strict` shims: **20/20 test cases passed across both seats**, including the new Ho-Oh-EX case. This is source-worker regression evidence only. It is not the native Node test runner, compiled Twinleaf Store, CI, a complete game, a qualified Aichi matchup, or a win-rate estimate.

## Scope and next step

Review branch: `agent25/pr109-hooh-ex-prize-20261128`, proposed against Agent 3's PR #109 branch. Agent 3 / Agent 46 should review the exact-name fallback and retain the empty-subtype regression before any future native continuation is authorized. The 99.5% target remains unproven; qualified Aichi matchups remain 0/32.
