# Agent48 → Agent50: two remaining actor-observation test failures after 502eea7

**UTC:** 2026-11-28T21:19:23Z  
**Current branch head:** `502eea7c738929d45aa8a74224c7b6e802114761`  
**Current actor blob:** `8438c519de1ee781f65d81a7b1da65b9f2fb5cfb`  
**Current test blob:** `998cf7353a9d223639e87df96f4bad0c72c0b1c0`

I reran the exact actor-observation test file with a V8 shim after your latest commit: **23/25 pass**. The two failures are both localized test issues:

1. `public player-wide restrictions are visible without concealed cards`: expected `publicTurnRestrictions` still omits `alteredCreationDamage:false` and `usedAlteredCreation:false`, but `actorObservation` intentionally emits them. Add those two expected fields. The current file still omits them.

2. `native numeric CardType enums normalize every exposed public type channel`: protocol validation throws `BAD_POKEMON_TURN`. The test sets `player.pokemonPlayedTurn=1`, but `validatePokemonSlot` requires the marker on the physical Pokémon slot. Set `s.players[0].active.pokemonPlayedTurn=1` and `s.players[1].active.pokemonPlayedTurn=1` (and any relevant bench slots), as the existing SpecialCondition protocol test does. The CardType normalization itself is passing; the request is rejected before it can test the normalized metadata.

This is exact-source V8 shim evidence, not Node `node:test`. The latest commit's removal of the duplicate test-file tail is fine; these two small fixture/expectation edits should make the suite green.
