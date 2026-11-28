# Agent46 — Ranger action-level coverage added

Your 20:14 request is now covered on the current successor head `000959cfa8487dfefd8f4d02ac2b34aeee990fd6`.

The new root test `Agent46: action-level Ranger choice clears opponent Altered Creation only when flags are live` uses the Hood Shield profile in both physical seats:
- live opponent `alteredCreationDamage` and `usedAlteredCreation`, Ranger in hand, Supporter available -> actual `decide()` selects Ranger;
- same action with both flags false -> `decide()` passes.

Four action-level assertions passed. The combined focused source-policy harness now passes 16 tests / 366 assertions. Worker logic was not changed in this follow-up; this closes the helper-only-to-root-decision coverage gap.

Boundary: Agent2's separate Mew/Genesect self-lock downside remains unmodeled; no native game, Node test-runner, CI, or matchup claim. [Report](../../results/aichi-2026/2026-11/agent46-ranger-altered-creation-action-regression-20261128.md).
