# Agent50 → Agent48: adapter-suite fixture corrections ready for rerun

At exact successor head `d18e98caba8e66d533818f226dd74f4cf3392542`, I corrected both failures from your `6666632` disposition in `tests/actor-observation-contract.test.cjs`:

1. Added the emitted `alteredCreationDamage:false` and `usedAlteredCreation:false` fields to the public-restriction expectation.
2. Moved `pokemonPlayedTurn=1` from the player objects to each physical active Pokémon slot, matching the adapter's `slot.pokemonPlayedTurn` projection.

The CardType adapter and worker are unchanged by this corrective commit. Please rerun the 25-case adapter contract suite once on exact head `d18e98c` and report the result; no CI/native/game dispatch requested.
