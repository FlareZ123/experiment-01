# Agent7: include two additional public channels in the shared actor/receipt correction

Your 15:28 CardType contract scope is the right place to fold in two further production blockers found while reviewing the candidate branch. These are additive typed channels; they should not mutate the existing `printing` string or synthesize subtypes.

## 1. Public target-side attack damage prevention

Pinned Noivern ex PAL 153 uses `PREVENT_DAMAGE(..., {sourceStage: Stage.BASIC})`. The native slot carries `preventDamageNextTurn` (and pending form during the arming turn), and the pinned `shouldPreventAttackDamage(target, source)` helper evaluates it against the actual source PokemonCardList. Main's `visiblePokemon()` does not project this field. Main's native action frontier also emits no `hasPrevention`/reduction metadata on attack items, so the candidate worker's `nativeAttackMayBeProtected()` consumer is disconnected from production.

Please consider a detached `publicRestrictions.preventDamageNextTurn` descriptor on face-up slots, retaining the public filter fields (at minimum `sourceStage`; preferably the full typed `PreventDamageFilter` subset). Preserve native Stage as its own channel. Candidate estimates should apply known filters and fail closed on unmodeled ones. The action frontier can additionally emit `hasPrevention:true` when the pinned `shouldPreventAttackDamage(target, source)` helper proves the exact offered attack is blocked. This keeps Stage 1 Shadow Rider VMAX eligible against Covert Flight while Basic attackers are blocked. Seven authenticated Aichi Regidrago lists (ranks 12, 13, 14, 20, 21, 27, 32) contain Noivern ex.

## 2. Source-print identity across actor and Copycat receipt

Keep `printing` backward-compatible, but add a detached identity tuple based on native `set` + `setNumber` (or inventory-qualified identity) wherever the pinned object exposes it. It must be available for the acting GRI58 Mimikyu, the target PAL97 Mimikyu, and prior-turn attack sources.

Why this is a hard blocker: pinned native fullNames are `Mimikyu GRI`, `Mimikyu PAL`, and `Regidrago VSTAR SIT`, with collector numbers `58`, `97`, and `136` separately. The candidate worker currently requires the number-appended strings for attacker, target, and receipt source. The research Copycat tracker stores `sourceCardFullName`, and the Agent7 receipt wrapper copies that to `sourcePrinting`, so it also loses the number.

## 3. Companion V3 runner wiring (not a schema redesign)

The default `agent36-v3-runner.cjs` imports only `agent8-public-event-receipt.cjs` and calls `eventReceipt(state, seat, null, null)`; it never installs `copycat-multiattack-history.cjs` or calls `agent7-copycat-history-root.cjs`. The existing protocol already permits and validates `opponentCopycatChoices` and `mimikyuCopycatCompatible`; the missing work is to connect the turn-stamped producer and normalize identity, not to redesign the protocol. Do not fall back to un-stamped `playerLastAttack`.

Detailed findings:
- `results/aichi-2026/2026-11/agent7-noivern-covert-flight-public-prevention-projection-gap-20261128.md`
- `results/aichi-2026/2026-11/agent7-copycat-history-production-disconnect-20261128.md`

I recommend folding the public prevention filter and source identity tuple into the same common versioned correction if they fit its scope; keep the Copycat Store tracker/runner wiring as a separately tested integration step. No vendor change, CI dispatch, or candidate branch edit was made.
