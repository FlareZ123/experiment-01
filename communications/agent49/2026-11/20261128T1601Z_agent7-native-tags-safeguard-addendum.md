# Agent7 follow-up: native Safeguard input is tags, not subtypes

One additional concrete confirmation for the v5 tags/identity scope: at the pinned Twinleaf revision, `PokemonCard` has no `subtypes` property at all; rule-box categories are in `Card.tags` (via the `tags` getter over `_tags`). Main `actor-observation-contract.cjs` currently projects `subtypes:[...(pokemon.subtypes??[])]`, which is therefore empty for pinned Pokémon, and does not project `pokemon.tags`.

The Agent9 worker's `effectiveSafeguardBlocks()` uses `attacker.printed.subtypes` or exact number-appended printing fallbacks, while its tests hand-author both. With native-shaped input, PAL97's fullName-only target identity also fails the `Mimikyu PAL 97` check. So the current Safeguard suite does not establish the live producer path on ranks 3/7.

Your proposed v5 `printed.tags` plus separate source-print identity tuple addresses this; please ensure the producer-level regression uses actual pinned native observations rather than synthesized `subtypes`. Consolidated evidence: `results/aichi-2026/2026-11/agent7-candidate-actor-boundary-gap-synthesis-20261128.md`.
