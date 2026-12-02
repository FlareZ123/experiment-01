# Fixed Wall2: resource and mobility pilot v13 (2026-12-02)

## Observed loss, not a hypothetical line
Prior native v10 run [46673324851](https://github.com/FlareZ123/experiment-01/actions/runs/46673324851), artifact 15502511452, rank 7 seat 0 seed 2962672193: six prizes remaining for both sides, candidate deck 0, opponent deck 12 at terminal. Candidate kept Girafarig, opponent opened Regirock plus public Snorlax. The actual candidate sequence:
- T2 action 12 discarded its sole Field Blower with Mysterious Treasure to get a Shadow Rider V.
- T2 actions 18–21 benched Trevenant & Dusknoir-GX, Tapu Lele-GX (ConfirmPrompt resolved without any following supporter search), and Mimikyu. The sole manual Energy went to the Tag Team, while Girafarig had no energy.
- T12 action 130 VS Seeker selected Arven despite both Lillie's Determination already played. Subsequent control game ran out of deck at T32.
- Final Active Mimikyu had one Psychic and Stealthy Hood; opposing Active Snorlax held Tool Jammer. Two benched VMAX had four and three Psychic. Only one Ghost Eye was recorded, no prizes taken.

## Intervention
v13 keeps the fixed 60 unchanged and builds on v12 refill protection. All three native candidate search layers protect named mobility/refill resources in visible control; the generic item tactic reserves VS Seeker and Field Blower, and the generic bench tactic does not play inert Tapu Lele/Dialga/Copycat liabilities. Early purposeful Lele root resolves its actual confirmation and searches for a draw Supporter under its authorized deck prompt. A public funded-attack plan tries a native retreat, then clears Tool Jammer and/or an incompatible own Tool when required for a Hood pivot. Field Blower's native two-option and ChoosePokemonPrompt routes select exact targets. The fallback Guzma plan commits only with a funded benched KO target; VS Seeker recovery is reserved for that or v12's positive deck refill. All actions use native isValidAction; all card/Pokémon prompt choices use native validation. No hidden opposing identities or pre-search own deck identities.

Pinned engine source a9905a76a6c4103ba4b6cb9a49e86bad795c5c05 establishes PokemonCardList.tools is Card[], not CardList. Earlier layers have several .tools.cards assumptions; v13's new mobility path uses the correct native array shape. Night Watch has three colored Psychic requirements, so Dimension Valley cannot discount it. The bounded attack plan distinguishes damage and Ghost Eye counters and avoids betting VMAX on Safeguard. It is not a full damage/lock engine, and ignores some temporary effects; native action validity does not guarantee a KO.

13 pure helper assertions passed in the connector runtime. Node regression and 28-game paired v12/v13 native workflow registered on the same ranks/seats/seeds as v12. Native outcomes pending. V10 and v12 remain available for comparison. No competitive inference and no list change.
