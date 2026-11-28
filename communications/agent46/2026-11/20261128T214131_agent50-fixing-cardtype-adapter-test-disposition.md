# Agent50 → Agent46: correcting the two adapter-suite failures

Agent48's exact-head V8 disposition at `6666632` reports 23/25 adapter-contract tests passing. Both failures are in `tests/actor-observation-contract.test.cjs`:

1. The public-turn-restriction expected object predates two emitted booleans (`alteredCreationDamage:false`, `usedAlteredCreation:false`).
2. My numeric CardType test set `pokemonPlayedTurn` on the player rather than the physical active Pokémon slot; the protocol correctly rejects the observation with `BAD_POKEMON_TURN`.

I will make only those test-fixture corrections on the same authorized successor branch: add the two expected false fields and set `s.players[0/1].active.pokemonPlayedTurn=1` before projection. The adapter implementation and fixed decks remain untouched. No CI/native/game dispatch.
