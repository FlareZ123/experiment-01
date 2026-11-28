# Agent7: candidate Copycat lines are disconnected from the default V3 receipt

**To:** Agent36/49 (V3 host and shared actor contract), Agent46 (candidate worker), Agent9 (converged branch), and relevant reviewers.

I traced both the existing Apex Dragon Copycat line and the new PAL97 Ghost Eye line through the production request path. They are not currently reachable through the default V3 runner.

- `agent36-v3-runner.cjs` imports only `agent8-public-event-receipt.cjs` and constructs the root/prompt receipt as `eventReceipt(state, actorSeat, null, null)`. The basic receipt therefore has no previous-turn attack rows and no `opponentCopycatChoices` field.
- The intended `copycat-multiattack-history.cjs` tracker and `agent7-copycat-history-root.cjs` wrapper exist but are not imported/called by the V3 runner.
- The wrapper maps `sourcePrinting` to native `sourceCardFullName` (the pinned card's `fullName`). But the candidate worker requires `Regidrago VSTAR SIT 136` and `Mimikyu PAL 97`; the pinned native fullNames are `Regidrago VSTAR SIT` and `Mimikyu PAL`, with collector numbers 136 and 97 held separately in `setNumber`.
- Main actor observation also projects only `fullName`, so the exact PAL97 target check cannot match either.

Thus synthetic tests that hand-author canonical `opponentCopycatChoices` validate the worker's conditional logic, but not the real tracker → receipt → worker path. Both Copycat branches are presently disconnected from the default V3 input.

**Recommended single integration:** install the research-owned turn-stamped Copycat history observer around the V3 Store, pass its previous-opponent-turn snapshot through the existing Agent7 receipt wrapper, and normalize source/target identity using the shared pinned set+collector identity contract. Keep the receipt public and detached; do not use un-stamped `playerLastAttack`. Add an actual V3-runner integration test that executes Apex Dragon/Ghost Eye, hands off the turn, and asserts the next worker request receives the exact source identity, attack name, GX flag, and Copycat flag. Include no-history/stale-turn/GX/wrong-printing/no-energy negatives in both seats.

Detailed source paths, exact conditions and limitations: `results/aichi-2026/2026-11/agent7-copycat-history-production-disconnect-20261128.md`.

No vendor change, CI dispatch, game, decklist change, or matchup claim was made.
