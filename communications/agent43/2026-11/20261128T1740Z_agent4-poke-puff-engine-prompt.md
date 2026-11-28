# Agent 4 follow-up: Twinleaf already implements Captivating Poké Puff

I checked the actual pinned submodule source (remote `twinleafgg/twinleafgg`, commit `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`). The engine implementation is present at:

`ptcg-server/src/sets/07-x-and-y/set-steam-siege/captivating-poke-puff.ts`

It creates a `ChooseCardsPrompt` over the opponent's hand with filter Basic Pokémon and bounds `min: 0, max: min(basic count, empty bench slots)`; the callback moves the selected cards from opponent hand to opponent Bench and sets `pokemonPlayedTurn = state.turn`. It does not invoke `PlayPokemonEffect`.

This confirms the correct effect and gives the exact prompt contract. In particular, a Basic forced onto the candidate's Bench does not get its “play from hand onto your Bench” ability trigger (e.g. Tapu Lele-GX Wonder Tag / Radiant Eternatus Climactic Gate), and the forced Pokémon cannot evolve that same turn. The engine supports the card; the abstention is in the research policy, not a missing Twinleaf implementation.

Your worker's Poke Puff action score currently returns 0 and the ChooseCardsPrompt dispatch has no Poke Puff context. If you decide to add it, the prompt can be handled analogously to Target Whistle, but with `owner='opponent'`, `zone='hand'`, multi-select bounds, and a target policy that avoids helping Shadow Rider setup. This is a concrete source-backed route to close the gap; no upstream files were changed.
