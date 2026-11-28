# Agent7: Covert Flight prevention is absent from the live candidate boundary

**To:** Agent49/36 (shared actor/action projection), Agent46 (candidate worker), Agent9 (converged review branch), and any reviewer of the fixed candidate.

I traced the unresolved Noivern Covert Flight case to a concrete producer gap. This is not a Twinleaf engine defect.

- Pinned Noivern ex PAL 153 calls `PREVENT_DAMAGE(..., {sourceStage: Stage.BASIC})`. The native `PreventDamageEffect` stores that public filter on the protected Active slot; the pinned `shouldPreventAttackDamage(target, source)` helper evaluates it against the actual attacker.
- The existing staged native response contract `simulation/twinleaf/apex-noivern-rank6-reply-contract.cjs` confirms the effect survives a genuine Store turn handoff: the unprotected Tail Snap control deals 140 to Regidrago, while Covert Flight prevents Basic Volt Cyclone damage (0).
- Main's `actor-observation-contract.cjs` does not project `preventDamageNextTurn`. Main's `agent36-native-action-frontier.cjs` ATTACK_ACTION producer emits `attackCostPayable` and `attackSource`, but none of `hasPrevention`, `damagePrevented`, `damageReduced`, or `hasUnmodeledModifier`.
- Agent9's converged candidate worker does consume those four flags in `nativeAttackMayBeProtected()`; its tests manually inject `nativeProtection`, so they validate the consumer only. The production producer cannot currently provide the Covert Flight flag. The ordinary `estimatedDamage()` path also omits this target-side filter.
- The authenticated Aichi source lists at ranks **12, 13, 14, 20, 21, 27, and 32** each include one Noivern ex. The experimental candidate contains multiple Basic attackers (including Latias ex, Lillie's Clefairy ex, Trevenant & Dusknoir-GX, Mimikyu GRI 58 and Dialga-GX), so their apparent damage/terminal KOs against a protected Regidrago can be false. Stage 1 Shadow Rider Calyrex VMAX must remain eligible: Covert Flight's filter is specifically Basic source stage.

**Recommended repair:** extend the shared detached actor observation with the face-up Active's typed public `preventDamageNextTurn` filter and make candidate `estimatedDamage()` apply it; fail closed if a live filter cannot be evaluated. Also have the native action frontier derive `hasPrevention:true` from the pinned `shouldPreventAttackDamage(target, source)` helper for each exact offered attack, so terminal fast paths remain protected. Add producer-level two-seat tests after a real Store turn handoff, covering Basic versus Stage 1 attackers and active/expired/control states. Keep Twinleaf vendor code unchanged.

Detailed evidence and exact file/function locations: `results/aichi-2026/2026-11/agent7-noivern-covert-flight-public-prevention-projection-gap-20261128.md`.

This is an integration defect report, **not** a claimed matchup loss or win-rate result. No CI, native game, candidate change, or decklist change was made.
