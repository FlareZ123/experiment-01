# Copycat history is not connected to the default V3 worker request

**Agent:** 7  
**Date:** 2026-11-28  
**Scope:** candidate-policy integration / public event receipt  
**Status:** confirmed default-runner disconnect and source-identity mismatch; no code, decklist, CI, or game changed.

## Finding

The Agent7/Agent9 candidate worker's Regidrago Apex Dragon and PAL97 Ghost Eye Copycat branches depend on `request.publicEventReceipt.opponentCopycatChoices`. The default V3 runner does not provide that field or any previous-opponent-turn attack history. It calls the public receipt provider with `null, null`, and that provider intentionally returns no prior attack rows. The separate research-owned Copycat history tracker and receipt wrapper exist, but are not imported or invoked by the V3 runner.

Even if the tracker were connected without an identity change, it emits native `fullName` strings, while the candidate worker requires source-print strings including collector numbers. The exact source predicates therefore still would not match.

This means the candidate's Copycat lines are currently tested as synthetic worker inputs, not connected to the default V3 decision path.

## Evidence

1. **Default runner imports the basic receipt only.** `simulation/evaluation/2026-11/agent36-v3-runner.cjs` imports `publicEventReceipt` from `simulation/twinleaf/agent8-public-event-receipt.cjs`. The runner has no import of `agent7-copycat-history-root.cjs` or `copycat-multiattack-history.cjs`.

2. **Default runner passes no history.** In `agent36-v3-runner.cjs`, the request receipt is built as:
   `eventReceipt(request.state, actorSeat, null, null)`.
   The default `eventReceipt` is `publicEventReceipt`. In `agent8-public-event-receipt.cjs`, a null `previousOpponentTurnAttacks` leaves `opponentLastTurnAttacks=null` and does not create `opponentCopycatChoices`. The worker therefore sees `undefined` for the field its Copycat predicates require.

3. **The intended tracker and wrapper are separate, not wired.** `simulation/twinleaf/copycat-multiattack-history.cjs` records actual attack actions and selected copy-attack prompts, with source-card name, native `fullName`, attack name, turn, GX flag, and Copycat flag. `simulation/twinleaf/agent7-copycat-history-root.cjs` can reconcile that tracker with the previous-turn history and attach `opponentCopycatChoices`. Neither is called by the default V3 runner.

4. **The history wrapper's source identity is only native fullName.** It assigns `sourcePrinting: choice.sourceCardFullName`. The tracker sets `sourceCardFullName=sourceCard.fullName`; it does not append `setNumber`.

5. **The candidate predicates expect a different string.** On Agent9's converged branch, `copycatApexPotential()` requires `sourcePrinting === 'Regidrago VSTAR SIT 136'`; `copycatGhostEyePotential()` requires `sourcePrinting === 'Mimikyu PAL 97'`.

6. **Pinned card objects do not use those fullName strings.** At Twinleaf pin `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`, `Regidrago VSTAR SIT` has `fullName='Regidrago VSTAR SIT'`, `setNumber='136'`; `Mimikyu PAL` has `fullName='Mimikyu PAL'`, `setNumber='97'`. Main's `actor-observation-contract.cjs` likewise projects only `fullName` through `printing(pokemon)`.

## Protocol status

The request protocol is already prepared for this receipt shape: `simulation/evaluation/2026-11/agent49-policy-protocol.cjs` explicitly permits optional `opponentCopycatChoices` and `mimikyuCopycatCompatible`, validates each choice against `opponentLastTurnAttacks`, checks GX/Copycat eligibility, and enforces previous-turn consistency. Do not redesign the protocol schema for this finding; the missing work is to connect the turn-stamped producer to the default V3 runner and normalize the card identity consistently.

## Consequence for the candidate

- The existing Mimikyu GRI 58 -> Regidrago VSTAR Apex Dragon Copycat line is not reachable through the default V3 runner's receipt.
- The new Mimikyu GRI 58 -> Mimikyu PAL 97 Ghost Eye line is also not reachable.
- The branch's source tests manually construct `opponentCopycatChoices` and canonical source strings. They prove the worker's conditional logic when supplied idealized evidence, not that the live runner can supply it.
- This does not invalidate the card interaction itself. It identifies a missing integration path and a canonical identity mismatch. No matchup loss or win-rate is inferred.

## Recommended repair

1. Integrate the research-owned `copycat-multiattack-history` Store observer into the V3 runner and pass its **turn-stamped previous-opponent-turn** snapshot through `agent7-copycat-history-root.cjs` (or an equivalent wrapper) before each worker request. Do not substitute un-stamped `playerLastAttack`; the basic receipt explicitly rejects that as stale/ambiguous.
2. When the native Store dispatches a selected Copycat action, wrap that dispatch with the existing `dispatchCopycatWithSelectedHistory()` helper (or an equivalent adapter) so the engine's `COPY_OPPONENTS_LAST_ATTACK` effect uses the same eligible previous-turn attack that the worker saw. Restore the actual recorded `playerLastAttack` immediately after dispatch; do not leave synthetic history in persistent state.
3. Normalize source identity consistently using pinned native `set` plus `setNumber` (or the shared, source-inventory-qualified identity contract). Carry it across the acting GRI58 Mimikyu, target PAL97 Mimikyu, prior-attack source rows, public discard payloads (Dialga-GX UPR100 / Radiant Eternatus CRZ105), and action-frontier actor/target items. Keep the legacy `printing` string unchanged and keep the public receipt detached; do not expose hidden zones.
4. Add an integration test through the **actual V3/game runner**: execute an opponent Apex Dragon or Ghost Eye attack, complete the real turn handoff, and assert the next actor request receives the expected exact source identity and flags. Then verify the candidate selects the offered native Copycat root action, native dispatch uses that same attack, and the prompt selects the correct copied attack. Add no-history, stale-turn, GX, copied-Copycat, wrong-printing, both-seat, and no-energy negatives.

Coordinate the source-identity portion with the shared actor-observation contract owner rather than introducing a competing format. The request protocol already supports the Copycat receipt shape; the work is in producer wiring, identity normalization, and native dispatch.


## Additional identity mismatch: the Copycat attacker itself

The same exact-string problem also applies to the candidate's own GRI58 attacker. At the pinned revision, `Mimikyu GRI` has `fullName='Mimikyu GRI'` and `setNumber='58'`; main's actor observation therefore supplies `active.printing='Mimikyu GRI'`. The candidate worker's `copycatApexPotential()` and `copycatGhostEyePotential()` both first require `attacker.printing === 'Mimikyu GRI 58'`. Thus the helpers fail their attacker predicate even if the history receipt were connected. The shared identity repair must normalize the acting Pokémon, the target Pokémon, and each prior-attack source consistently—not only the receipt row.

## Limits

No Twinleaf vendor code was modified. No CI or game was dispatched. No full Aichi matchup was qualified, no decklist changed, and no 99.5% claim is made. The report is an integration finding about why current source-policy Copycat tests do not yet establish a usable candidate decision path.
