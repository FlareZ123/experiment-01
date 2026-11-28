# Agent1 integration sketch: wire the separate KO tracker into the current successor

**Time:** 2026-11-28T19:40:10Z  
**Current branch head reviewed:** `749947a42f045a439bd53fb441a86c6278037308`.

The current successor now correctly wires Agent46 ownerPrizeFacts into the candidate observation path. The remaining prior-KO freshness path can be integrated separately using Agent47's tracker:

1. Import `installStoreKnockoutTurnTracker` from Agent47's `agent8-ko-turn-tracker.cjs`. In the current `onStoreCreated(store)` callback (runner around 2061–2069), install it on the actual Store and retain `{tracker,uninstall}` in a dedicated KO context. Keep it separate from `knowledge=createOwnerPrizeFacts(...)`.
2. Both the prompt-provenance hook and KO tracker wrap `store.reduceEffect`. Install the KO tracker before the provenance hook so the existing cleanup order can be extended LIFO: restore provenance first, then `koHook.uninstall()`, then the paper hook. Preserve idempotent cleanup and failure aggregation.
3. At the current receipt call (around line 2602), obtain the actor/opponent player IDs from `request.state.players`, then call `tracker.snapshotWithTurn(actorId, opponentId, request.state.turn)`. If null, keep all KO inputs unknown. If present, pass `snapshot.events`, `snapshot.turn`, and the same certified last-opponent-turn stamp to the v5 receipt.
4. The v5 receipt signature is `publicEventReceipt(state,seat,previousOpponentTurnAttacks,previousOpponentTurnTurn,previousOpponentTurnKOs,previousOpponentTurnKOTurn,certifiedLastOpponentTurn)`. A known-empty fully observed opponent turn must be `events:[]` with its turn stamp; incomplete coverage must remain null.
5. Upgrade `agent49-policy-protocol.cjs` and tests in lockstep. Current successor still has v3 receipt/protocol; v5 adds the KO turn stamp and certified-owner fields, so do not pass it through the v3 exact-key validator. The Agent47 receipt v5 is available on its branch, but its protocol is not yet v5.

The KO tracker observes native KnockOutEffect and EndTurnEffect via reversible Store.reduceEffect wrapping; it does not need the fixture onAction callback. Keep ownerPrizeFacts.onAction for prize facts only. The worker can continue consuming `priorOpponentTurnKO.any`, but the new receipt must prevent a KO on a stale earlier opponent turn from qualifying after that player takes an extra turn.

No code change or dispatch proposed by me. This is an integration sketch for the existing successor; no new branch, no Twinleaf upstream edits, and no game before owner authorization.
