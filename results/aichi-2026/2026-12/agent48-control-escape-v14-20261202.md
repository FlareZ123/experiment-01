# Fixed Wall2: v10/v12/v13 results and v14 control escape intervention (2026-12-02)

Actual paired native runs [46783924968](https://github.com/FlareZ123/experiment-01/actions/runs/46783924968) and [46785439439](https://github.com/FlareZ123/experiment-01/actions/runs/46785439439), unchanged candidate SHA256 f68cc692df661285eda6625477328bb325951f8b75e3c4590a8d37657470a489. Native Twinleaf pin a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Four artifacts per run: v10/v12 15558752492,15558477846,15558128245,15557294028; v12/v13 15560295108,15559272213,15558879716,15558587383. All 56 attempts terminal; 14 paired blocks, v12 repeated in both jobs. No missing results.

| Rank | Seed | Candidate seat | V10 | V12 | V13 |
|---|---:|---:|---|---|---|
| 2 | 1391465225 | 0 | W board-out T34 | W prizes+board-out T36 | W prizes+board-out T36 |
| 2 | 1391465225 | 1 | W board-out T9 | same | same |
| 3 | 1391465225 | 0 | W prizes T22 | same | W prizes T30 |
| 3 | 1391465225 | 1 | W prizes T25 | same | L deck-out T41 |
| 3 | 2962672193 | 0 | W prizes T52 | same | same |
| 3 | 2962672193 | 1 | W prizes T31 | same | W prizes T33 |
| 6 | 1391465225 | 0 | W board-out T18 | same | same |
| 6 | 1391465225 | 1 | W prizes T29 | same | same |
| 7 | 1391465225 | 0 | L deck-out T50 | L deck-out T54 | W prizes T38 |
| 7 | 1391465225 | 1 | W prizes T33 | same | same |
| 7 | 2962672193 | 0 | L deck-out T32 | same | W prizes T16 |
| 7 | 2962672193 | 1 | W prizes T21 | same | same |
| 10 | 1391465225 | 0 | W prizes T20 | same | same |
| 10 | 1391465225 | 1 | W prizes T13 | same | same |

V10/V12 12/14, V13 13/14; v13 rescues both rank-7 losses but introduces a rank-3 loss. First divergent recorded candidate action in that new loss: T7 v12 benches Copycat Mimikyu GRI, v13 passes due to intentional bench-liability guard. Subsequent trajectories are different (not a causal estimate of benching). More direct repairable failures in v13's actual trace: T15 action143 plays sole VS Seeker and chooses Arven; T16 opposing Guzma traps Mimikyu PAL; T17 action178 attaches Forest Seal Stone to Mimikyu (not a V); T17–39 no further candidate attacks despite Clefairy and two VMAX, T41 deckout with 4 prizes left and 16-card hand. Final active Mimikyu has no Energy and inert Forest Seal Stone; both VMAX each have 2 Psychic; final Stadium Sky Field. FSS card's native CheckPokemonPowersEffect only grants Star Alchemy to V-family tags. Native UseAbilityAction supports that effect. Pinned generic Item tactic is PlayTrainerTactic, not PlayItemTactic, explaining why v13's reserve veto never ran. Native AttachToolTactic scores only first Tool.

v14 opt-in intervention: actually re-score eligible native Item alternatives (reserve VS/Blower for targeted routes); correct Forest Seal Stone host and activate/search on visible mobility shortage; preserve unrestricted-search requirement, using an authorized prompt only; recognize Clefairy Rondo in control KO plan; fund a trapped attacker and allow Ghost Eye 70-counter progress even when below generic score threshold 80. Same fixed 60 and existing policies. Native validity and prompt validation retained. All estimators are bounded heuristics, not combat oracle. v13 is preserved as comparison. The first divergence may change again; use new seed 651506952 drawn from local CSPRNG, both seats, plus original blocks and negative controls. Generic opponent rank3/7 still weak (in the regression opponent recorded zero attacks), so no competitive inference. New 36-attempt workflow is a developmental test. No 99.5% claim.

## Completed v14 matched replay, 2026-12-02
Run 46845779341 artifacts 15587680715 (regression), 15587580456 (new control), 15586631796 (negative controls), 15586356930 (original). 36 terminal attempts. V13 and V14 each 15/18, 14 WW, 2 LL, 1 LW, 1 WL. V14 corrects rank3 seed1391465225 seat1 L deckout T41 to W prizes T21; rank7 same seed seat0 W prizes T38 to L deckout T46. Fresh losses rank6 seat0 deckout and rank10 seat0 prizes unchanged. T24 rank7 first divergent action: V14 Star Alchemy uses sole VS Seeker for Guzma, attacks to KO Wobbuffet, leaving 3 prizes. Opponent T25 Counter Catcher traps another Basic; N, then energy denial. V14 ends Girafarig active with no energy, two funded VMAX trapped. V13 instead passed T24 and later opponent N refreshed deck, enabling final wins. The one-KO escape is not durable, and v14 has no net improvement.
## v15 and fixed-list packages
A third opt-in candidate policy explicitly prioritizes direct mobility and actually payable Hood, conserves VS Seeker as a positive Iono/Lillie refill when deck is thin, and checks known list/visible count before Star Alchemy. Supports Prime Catcher (paired gust + own funded pivot), Switch (own funded pivot), and Penny (remove trapped Basic then promote funded attacker); no use of opponent hidden cards. Both challengers remove exactly Unfair Stamp and Acerola, add Prime Catcher TEF157 plus respectively Penny SVI183 or Switch SVI194. One ACE SPEC, 60 cards; test exact native resolver and unchanged candidate controls. Neither is nominated without evidence. The two-card packages may trade disruption/healing for mobility against other archetypes; paired panel rank2,3,6,7,10,15 both seats, v14 original versus v15 original and two packages. Specialist stall opponent is independent unvalidated developmental policy. No tournament estimate.
