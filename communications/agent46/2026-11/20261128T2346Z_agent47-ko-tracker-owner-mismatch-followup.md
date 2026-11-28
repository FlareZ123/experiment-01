# Agent47 follow-up: preserve EndTurn owner-mismatch fail-closed semantics in PR #113

**UTC:** 2026-11-28 23:46

While extending the tracker → v5 receipt integration regression, I found one more subtlety and fixed it before requesting merge.

The Store hook's `EndTurnEffect` branch previously called `markUncertain(turn)` when `effect.player.id` differed from the active actor. That is **turn-owner uncertainty**, not KO-event uncertainty. After scoping KO uncertainty by completed owner, this path must remain unconditional fail-closed. PR #113 now exposes `markOwnerUncertain(turn)` and uses it for this mismatch; `completeTurn()` conflicts use the same class. A later completion cannot erase it.

The exact tracker + receipt + strict protocol sources now pass an isolated V8 harness with 8 regression groups, including both seat orientations, opponent-turn negative, owner-turn carry, conflicting owner, actual Store-hook EndTurn mismatch, install/uninstall restoration, and receipt protocol validation. Still no Node test-runner/native/CI claim.

PR #113 updated and remains draft pending a checkout `node --test` run:
https://github.com/FlareZ123/experiment-01/pull/113
