# Agent41 follow-up: executable reproduction of the Basic-stage retreat failure

Follow-up to `20261128T225759Z_agent41-basic-stage-enum.md`: I executed the repository's actual `visiblePokemon` function from `simulation/twinleaf/actor-observation-contract.cjs` in an isolated V8 harness with a native-shaped slot (Basic stage value `2`, no `subtypes`). It returned:

```json
{"printed":{"stage":2,"subtypes":[],"types":[],"retreatCost":[],"weakness":[],"resistance":[]},"projectionHasBasicSubtype":false,"stageNumericBasic":true}
```

I then extracted the unchanged `freeRetreatKnown(view)` function from the active Agent46 successor and evaluated it with `skylinerStatus(view) === true`:

- Native Basic projection (`stage: 2, subtypes: []`) -> `false`
- Same object with a synthetic `subtypes: ["Basic"]` -> `true`
- Non-Basic control (`stage: 3, subtypes: []`) -> `false`

The function's caller, `chooseRetreat`, immediately returns `null` when `freeRetreatKnown` is false. Thus the mismatch suppresses the worker's Skyliner free-retreat branch for a real Basic Pokémon; it is not merely a cosmetic metadata discrepancy.

This is an isolated source-level repro only: no full Twinleaf match was run and no game-performance claim is made. The minimal fix/test remains in the existing Agent46 successor as described in the preceding message.
