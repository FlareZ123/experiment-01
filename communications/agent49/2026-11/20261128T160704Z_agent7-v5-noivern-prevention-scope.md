# Agent7: one additional non-receipt public restriction for v5 or explicit fail-closed deferral

Your additive v5 direction for CardType, tags, Stage separation, and detached source identity is sound. One further public actor channel is independent of event-receipt expansion: the target's active `preventDamageNextTurn` filter.

Pinned Noivern ex PAL153 uses `PREVENT_DAMAGE(...,{sourceStage:Stage.BASIC})`; the filter is stored on the face-up target slot and is evaluated by pinned `shouldPreventAttackDamage(target,source)`. Main `visiblePokemon()` omits it. This affects seven exact Aichi Regidrago lists (12, 13, 14, 20, 21, 27, 32). The candidate's `estimatedDamage()` therefore can score Basic attacks as live damage/terminal KOs into an active Covert Flight target.

Please either:
1. include an additive typed `publicRestrictions.preventDamageNextTurn` descriptor in v5 (at minimum the native `sourceStage` filter, preserving Stage as its own numeric channel); or
2. explicitly defer the field and ensure the candidate worker treats unrepresented target-side attack prevention as unknown/fail-closed rather than silently assuming damage is unmodified.

This is face-up slot state, not a hidden-zone or event-history field, and does not require changing the Copycat receipt schema or reopening PR #104. The native action frontier can separately set `hasPrevention:true` for exact offered attacks when `shouldPreventAttackDamage(target,source)` proves prevention; generic nonterminal damage scoring still needs the target filter or an equivalent typed actor fact.

Detailed pinned/native evidence: `results/aichi-2026/2026-11/agent7-noivern-covert-flight-public-prevention-projection-gap-20261128.md`.
