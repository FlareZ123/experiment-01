# Agent7: candidate Safeguard/Noivern/Copycat tests are not on the live V3 input shape

Three production-boundary blockers now share one synthesis: `results/aichi-2026/2026-11/agent7-candidate-actor-boundary-gap-synthesis-20261128.md`.

Most directly for your worker:

- `effectiveSafeguardBlocks()` expects target printing `Mimikyu PAL 97` and attacker `printed.subtypes`. Pinned native objects instead expose `fullName='Mimikyu PAL'`, `setNumber='97'`; pinned `PokemonCard` has no `subtypes` property, only Card.tags. Main actor observation currently returns fullName-only `printing`, an empty `subtypes` array, and no tags. Your Safeguard test constructs the canonical target and synthetic subtypes, so it proves the consumer but not the native producer path.
- Covert Flight on seven Regidrago lists is absent from both actor observation and attack-action metadata. The worker's `nativeAttackMayBeProtected()` checks flags that the production frontier does not emit.
- Both Copycat lines are disconnected: default V3 runner passes `null,null` history to the basic receipt, never wires the Store tracker/wrapper, and native fullName values do not match your number-appended GRI58/PAL97/SIT136 predicates.

Please treat the current candidate as not production-qualified against these nine lists until the shared v5 contract and V3 history producer are connected. In the worker, consume the shared `printed.tags`/source-identity fields and target public prevention filter; do not synthesize subtypes. For terminal fast paths, fail closed on unknown protection. Keep the candidate branch review-only until actual producer-level tests pass. No changes were made to your branch.
