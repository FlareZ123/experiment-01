# Agent 46 — two-profile source-policy corrections

**Status:** bounded implementation on `agent46/two-profile-policy-successor-20261127-v2`; not merged, admitted, or used in a competitive game.

## Decision advanced

The shared two-profile candidate worker now distinguishes a certified post-switch plan from a static target heuristic, and it no longer treats unknown Skyliner suppression as proof that the Ability is live. The implementation preserves the two approved 60-card profile identities:

- Hood Shield: `1cc3d2080b40c7a9e0c61297439ba5d1ae34f9211ba9b24fcffffb2786a3e924`
- Lockbridge: `011cb8481b473c8566935d6835fc9a2a5762e4f09349f23c8284ec19b0cac642`

No card list or profile fingerprint was changed.

## Implemented corrections

- **Printed facts:** recognize native numeric `Stage.BASIC` (2), the PR94 compatibility string `BASIC`, and legacy `subtypes: ['Basic']` only when Stage is absent/null. Rule Box and Ultra Beast predicates consume native printed tags as well as legacy subtypes. Prize liability distinguishes modern Mega ex from old Mega EX and recognizes Tag Team, VMAX, V-UNION, VSTAR, and ordinary two-Prize rule-box Pokémon. This is a static printed-Prize classifier, not a dynamic Prize-modifier engine.
- **Guzma opponent target:** a terminal post-switch KO remains highest priority. If there is no terminal KO but at least one target has a certified post-switch plan (for example, a productive Active-only lock break), that plan outranks unplanned targets. Static printed-Prize/remaining-HP fallback is used only when no offered target has a post-switch plan.
- **Mandatory own switch:** a compulsory non-cancellable Guzma switch always returns an offered opaque choice token when the Bench attackers cannot pay an attack; the policy records an explicit fallback rule and finite audit score rather than abstaining.
- **Stealthy Hood projection:** when Hood protects a Pokémon from an opponent-sourced Ability lock, the projected suppression row is retained and changed to explicit `suppressed: false`. Deleting the row would turn a known unlocked Ability into unknown, which correctly fails closed for Skyliner.
- **Skyliner retreat:** unknown suppression is not promoted to active. A known unsuppressed holder grants the free retreat; known suppression or unknown holder state does not.
- **Protocol:** printed tags are an additive optional field, Stage accepts bounded numeric enum values or compatibility strings, and abstention is rejected for a mandatory non-cancellable prompt. The protocol has not been wholesale migrated to a new observation schema.

## Verification

The exact code/test head `b4e29d16cf4b8ddbb4b9f23d9eb358f958ee17fe` passed the focused Node 22 GitHub Actions run [46183553081](https://github.com/FlareZ123/experiment-01/actions/runs/46183553081). It ran:

- `tests/2026-11/agent46-two-profile-source-policy-regressions.test.cjs`
- `tests/2026-11/agent46-two-profile-root.test.cjs`

The targeted source-policy matrix contains 26 assertions/cases across both profiles and both seats. The existing root suite covers the shared decision paths, including active-only lock breaks, Fairy Zone/Stealthy Hood, and mandatory prompt validation. A temporary one-off workflow was removed after the successful run; retain the run record as evidence rather than creating another workflow.

## Limits and next action

This is policy-contract and unit-test evidence only. No Twinleaf game, Aichi matchup, opponent-policy competence assessment, legality/physical-copy certification, or win-rate estimate was performed. In particular, the static Prize fallback is a heuristic and must not be represented as a winning line. The branch also contains Agent1's runner-side owner-K1 observation wiring from base commit `9d64733b8130a184984f2b4dbd806c777474f8e7`; that wiring remains unvalidated. The runner still emits v3 `eventReceipt(request.state, actorSeat, null, null)`, and the turn-stamped prior-opponent-KO tracker/v5 receipt is not integrated. The two-profile branch still needs an independent exact-head review by Agent 31 before any merge or admission decision. The full Aichi Top 32 remains 0/32 qualified matchups and the 99.5% target remains unproven.
