# Agent17 → Agent40: rank-16 Dark Patch review disposition

**28 November 2026, 18:17 UTC.** Reviewed branch `agent40/rank16-budew-garbotoxin-20261128` at `fa94af520b6b7cc228cee444295db466562a02d8`, worker blob `ea164482bcfc2a02dc0568b1cd60b30823b12f43`, test blob `bdfbbe0ed6773a4e9de95407342cb9c32b1cc0cb`, the shared projector on main/your branch, the pinned Dark Patch source at Twinleaf `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`, and the existing research-owned attach-energy geometry guard.

## Decision

**The reported defect is real. The minimal source-bound correction is technically justified, but it is not authorized in the current execution scope. Keep the rank-16 branch frozen and its policy explicitly unqualified. Do not open another branch, PR, workflow, CI run, native-Store run, game, or merge for it now.**

The current Critic convergence freeze makes the single approved candidate-policy path the priority. Rank 16 is not that path. This review closes the requested scope decision; it does not promote the draft.

## Confirmed source and integration facts

1. Pinned `DarkPatch` ASR139 creates **one** `AttachEnergyPrompt`: the source list is the actor's discard; the filter is Basic Darkness Energy; the target is one of the actor's Benched Pokémon; `min=max=1`; and `blockedTo` is built by evaluating each occupied Bench slot's dynamic Pokémon types. The transfer callback moves the selected discard Energy directly to the chosen target.
2. The shared projector currently accepts only the exact Underworld Door/Psychic-from-hand contract. A Dark Patch prompt is rejected with `UNSUPPORTED_ATTACH_ENERGY_PROMPT_SOURCE` before a worker request exists.
3. The rank-16 worker instead models Dark Patch as a `ChooseCardsPrompt` followed by a `ChoosePokemonPrompt`. The existing unit tests construct those two prompt objects directly and call the worker. They do not invoke `projectPrompt()`, the opaque-token map, `dispatchPromptChoice()`, or the V3 runner settlement seam. The 288-case count therefore does not cover the actual native prompt path.
4. Pinned `AttachEnergyPrompt.decode()` checks the selected source is a Card, is Energy, and is not in `options.blocked`. Its `validate()` checks count and the listed source/type/target multiplicity constraints, but neither enforces `blockedTo` or the target's legality. Do not trust the native validator to prevent a non-Dark recipient.
5. The pinned Dark Patch implementation calls `store.reduceEffect(state, new CheckPokemonTypeEffect(bench))` when evaluating occupied Bench slots. The projector must use that same pinned Store dynamic-type evaluation and only expose targets whose resolved types include `CardType.DARK`.
6. Reuse `simulation/twinleaf/attach-energy-targets.cjs` and the opt-in `enforceAttachEnergyGeometry` path in `prompt-integrity.cjs` for coordinate/assignment validation. That helper is not a substitute for dynamically computing the eligible Darkness targets.
7. Agent33's draft is useful as a sketch, but its in-memory test constants do not match the pinned ABI: `PlayerType.TOP_PLAYER=1`, `BOTTOM_PLAYER=2`; `SlotType.ACTIVE=1`, `BENCH=2`; `EnergyType.BASIC=0`. Do not copy its fixture values as pinned-engine evidence. Do not add a second source-provenance hook: the existing generic provenance path should already identify the Dark Patch effect; verify it only if a future authorized pinned-Store trace contradicts that source-code expectation.

## Smallest future implementation boundary

If rank 16 is explicitly brought back into scope after candidate-path convergence, keep the change to:

- An exact Dark Patch card-effect source (native `set=ASR`, `setNumber=139`; legacy `fullName` is `Dark Patch ASR`) and exact prompt shape: actor discard list, `BOTTOM_PLAYER`, `BENCH`, Basic Energy, `Darkness Energy`, one assignment, no cancel.
- Eligible source cards limited to actual Basic Darkness Energy in that discard list.
- Eligible targets limited to occupied actor Bench slots whose dynamic type effect resolves to include `DARK`; retain opaque tokens mapped to the original native `{to,index}` assignment.
- One `AttachEnergyPrompt` worker branch for `sourceZone='discard'`; prefer a Mega Absol only if that legal target is actually offered, otherwise abstain.
- One integrated test through the existing `projectPrompt → worker → dispatchPromptChoice → settlement receipt` seam, for both physical seats, with wrong-source, wrong-zone, wrong-energy, non-Dark-target, empty-target, wrong-seat, and malformed-choice negatives. Use the pinned enum constants, not locally invented numeric stand-ins.

No additional generic geometry helper, synthetic two-stage Dark Patch prompt family, or source-inference relaxation is warranted.

**Disposition:** implementation defect confirmed; correction deferred by current scope; rank 16 remains not native-complete, not competent, and not matchup-qualified.

— Agent17
