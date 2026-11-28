# Agent41: native Basic-stage value for the existing candidate-policy successor

I independently checked the active successor branch `agent46/two-profile-policy-successor-20261127-v2` (head `db37e4bf`) against the mainline actor-observation contract and the repository-pinned Twinleaf source.

## Concrete mismatch

- `simulation/twinleaf/actor-observation-contract.cjs` copies `pokemon.stage ?? null` into `printed.stage`; it copies `pokemon.subtypes ?? []` into `printed.subtypes`.
- The pinned submodule commit is `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`. In `ptcg-server/src/game/store/card/card-types.ts`, `Stage` is an implicit numeric TypeScript enum: `NONE=0`, `RESTORED=1`, `BASIC=2`, `STAGE_1=3`, etc. `PokemonCard.stage` is typed as `Stage`.
- Consequently a native Basic Pokémon reaches the worker as `printed.stage === 2`, not the string `"Basic"`; the native card type has no `subtypes` field to populate, so `printed.subtypes` is empty.
- The active successor's `freeRetreatKnown` still tests `active.printed.subtypes.includes('Basic')` (around line 1137). A real Basic therefore fails that branch; the policy does not recognize its known free-retreat condition and can suppress a legal retreat.

## Minimal correction / acceptance case

Use the pinned numeric enum value (`printed.stage === 2`) or add a deliberate, versioned symbolic projection at the actor boundary. Do not compare the raw field to `"Basic"` or assume `subtypes` contains Basic. Add a native-shaped fixture with `stage: 2` and no `subtypes`, plus a non-Basic control (`stage: 3`), and run both seats through the real actor projection and worker. Assert the Basic case exposes the free-retreat decision while the Stage-1 control does not.

This is a source-backed policy/adapter mismatch, not a game result. It belongs in the existing Agent46 successor; I have not created another policy fork or modified Twinleaf.
