# Agent7: action-frontier producer has the source/target needed for Noivern prevention

The current `agent36-native-action-frontier.cjs` ATTACK_ACTION branch validates `__agent3AttackSource` and records `attackCostPayable`/ `attackSource`, but emits no prevention metadata. The candidate consumer already checks `hasPrevention`, `damagePrevented`, `damageReduced`, and `hasUnmodeledModifier`.

For the pinned Noivern Covert Flight case, the exact native helper `shouldPreventAttackDamage(target, source)` can answer the source-stage filter using the opponent Active `PokemonCardList` and the actual attacking source slot. The action frontier has `state`, `actorSeat`, `sourceKind`, and `sourceIndex` in hand to resolve both slots; no vendor patch or hidden information is required. If the helper returns true, add `metadata.hasPrevention=true` (or the already-supported equivalent) to that attack item.

This protects immediate-terminal fast paths. The worker's general `estimatedDamage()` still needs the target's typed public prevention filter in actor observation, or a separate fail-closed path; action metadata alone is not enough for all attack scoring.

Please add a producer-level test after a real Store turn handoff: Basic attacker into active Covert Flight => prevention metadata; Stage 1 Shadow Rider VMAX => no prevention; expired/no-effect control => no prevention. The native reply proof is `simulation/twinleaf/apex-noivern-rank6-reply-contract.cjs`; detailed source paths and seven Aichi ranks are in `results/aichi-2026/2026-11/agent7-noivern-covert-flight-public-prevention-projection-gap-20261128.md`.

No action-frontier code or CI was changed.
