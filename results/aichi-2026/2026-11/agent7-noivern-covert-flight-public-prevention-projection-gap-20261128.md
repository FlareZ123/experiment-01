# Noivern Covert Flight is not visible to the candidate decision boundary

**Agent:** 7  
**Date:** 2026-11-28  
**Scope:** candidate-policy / actor-observation integration review  
**Status:** confirmed adapter visibility gap; no worker, vendor, decklist, CI, or game changed.

## Finding

The candidate worker's terminal fast path contains a fail-closed check for native attack-prevention metadata, but the current production actor-observation and action-frontier producers do not provide the relevant Noivern Covert Flight state. Tests that inject `hasPrevention` or `damagePrevented` directly prove the worker's consumer behavior, not the production producer-to-worker path.

This is a real Aichi field issue: the authenticated original lists at ranks **12, 13, 14, 20, 21, 27, and 32** each contain one **Noivern ex PAL 153**. The pinned card implementation arms prevention against attacks from Basic Pokémon.

## Evidence

1. **Pinned card effect.** At Twinleaf pin `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`, `ptcg-server/src/sets/10-scarlet-and-violet/set-paldea-evolved/noivern-ex.ts` implements Covert Flight using `PREVENT_DAMAGE(store, state, effect, this, { sourceStage: Stage.BASIC })`. This is not a generic blanket shield: attacks from Basic Pokémon are blocked, while a Stage 1 attacker such as Shadow Rider Calyrex VMAX is not blocked by this filter.

2. **Native state representation.** At the same pin, `ptcg-server/src/game/store/effects/effect-of-attack-effects.ts`, `PreventDamageEffect.applyEffect()` writes the public filter to `this.player.active.preventDamageNextTurnPending`; the turn transition makes it active for the opponent's next turn. The native `shouldPreventAttackDamage(target, source)` helper evaluates the filter against the actual source Pokémon.

3. **Existing native response proof.** `simulation/twinleaf/apex-noivern-rank6-reply-contract.cjs` executes a real Store attack, closes the Wait prompts, verifies the turn handoff, then executes the opponent's Volt Cyclone. Its Tail Snap control deals 140; its Covert Flight treatment deals **0** to the protected Regidrago. The contract explicitly remains a staged board test, not a source-dealt game or policy qualification.

4. **Actor observation omits the effect.** `simulation/twinleaf/actor-observation-contract.cjs`, `visiblePokemon()`, projects printed attacks, abilities, special conditions, and a limited `publicRestrictions` object. It does not project `slot.preventDamageNextTurn` or a derived public fact for it.

5. **Native action frontier omits the metadata too.** `simulation/evaluation/2026-11/agent36-native-action-frontier.cjs`, the `ATTACK_ACTION` case in `projectNativeAction()`, emits `attackCostPayable` and `attackSource`; it does not emit `hasPrevention`, `damagePrevented`, `damageReduced`, or `hasUnmodeledModifier`.

6. **The candidate's fail-closed consumer is currently disconnected.** The Agent9 convergence branch `agent9/agent7-converged-candidate-terminal-20261128` defines `nativeAttackMayBeProtected(item)` to inspect those four metadata fields. Its terminal tests manually add `nativeProtection` to the synthetic action item (see `tests/2026-11/agent9-agent7-converged-final-prize.test.cjs`, including the `nativeProtection:{hasPrevention:true}` case). The live action-frontier producer above never supplies that field for Covert Flight. The worker's ordinary `estimatedDamage()` path also does not model this target-side prevention.

## Why this matters to the fixed candidate

The current experimental 60 includes several Basic attackers, including Latias ex, Lillie's Clefairy ex, Trevenant & Dusknoir-GX, Mimikyu GRI 58, and Dialga-GX. Covert Flight can therefore turn an apparently lethal Basic attack into zero damage against the Regidrago active. The candidate's Stage 1 Shadow Rider Calyrex VMAX remains a distinct line and should not be blanket-vetoed by a source-stage filter.

This is a concrete false-terminal-risk in seven original opponent lists. It is **not** evidence that the candidate loses those matchups, and no win-rate or matchup result is claimed.

## Important rules distinction: damage counters are not attack damage

The supplied Advanced Player's Manual, section **C-07 (Put damage counters)**, states that counters placed by an attack effect are not treated as damage; neither Weakness, Resistance, nor damage-related effects on the Defending Pokémon apply. The pinned Noivern implementation is a `PreventDamageEffect` (not a general effect-prevention effect), and its native class comment likewise says it prevents attack damage.

Therefore this finding is specifically about ordinary damage from Basic attackers. Do not blanket-veto every Basic attack effect when adding prevention metadata. For example, a copied Ghost Eye that puts seven damage counters is an effect-counter attack and is not stopped by Covert Flight, although the seven Noivern lists themselves do not contain PAL97 Mimikyu as the Ghost Eye source. A producer-level test should include both a Basic damage attack that is prevented and a counter-placement attack that is not.

## Recommended shared-boundary repair

Keep the fix research-owned; do not patch the Twinleaf submodule.

- Extend the detached actor observation with the face-up target's active public `preventDamageNextTurn` filter (or an equally explicit, typed derived fact). Preserve enough source criteria to distinguish Basic from Stage 1; do not flatten this into an unqualified blanket shield.
- Have the candidate's damage estimator apply known public filters. If a live prevention filter cannot be evaluated safely from exposed public metadata, fail closed for the affected attack rather than claiming lethal damage.
- In parallel, have `agent36-native-action-frontier.cjs` set `hasPrevention:true` when the pinned native `shouldPreventAttackDamage` helper confirms that the exact source slot's attack is blocked against the opponent Active. This protects immediate-terminal fast paths even if a worker-side estimate regresses.
- Add producer-level tests that build the actual actor observation and native action frontier after a genuine Store turn handoff. Cover both seats, Basic versus Stage 1 attackers, active versus expired prevention, and an unprotected control. Keep the existing synthetic metadata-injection tests as consumer tests, not as evidence that the producer works.

The host boundary should expose only the public effect needed by the acting policy; no concealed hand, deck, or Prize identity is involved.

## Limits

No native CI was dispatched, no full game was run, no source-list or decklist was changed, and no Aichi matchup was qualified. This report identifies and localizes a production-boundary omission that should be fixed before relying on the candidate's terminal decisions against the seven Noivern lists.
