# Prime Incense factorial: adverse fresh panel, no promotion

Run [47518508974](https://github.com/FlareZ123/experiment-01/actions/runs/47518508974), checkpoint ebf5dee406808fd90d808e4aebb85ed79bec4731, pinned Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. All 11 jobs successful, nine unit tests per job, 88/88 terminal native games with no reported errors. Outcomes from the eight-record JSON stdout in each completed compare job; seat equality determines candidate win. These are developmental, not qualified games. Full native trace artifacts are retained by the run.

| Original rank/seed | Source | CatchPenny | Trolley | Prime Incense | Trolley Incense |
|---|---|---|---|---|---|
| 10/1007684164 | v3 | LL | WL | LL | LW |
| 10/1007684164 | v5 | LW | WW | LW | LW |
| 10/4019639801 | v3 | LL | WL | LL | WL |
| 10/4019639801 | v5 | LL | WL | LL | WL |
| 32/607676209 | v3 | LL | WL | LL | LL |
| 32/607676209 | v5 | LL | WL | LL | LL |
| 32/2676220240 | v3 | LL | LL | LW | LL |
| 32/2676220240 | v5 | LL | LL | LW | LL |
| 14/2103273569 | v3 | WL | LL | WL | WL |
| 14/2103273569 | v5 | WL | LL | WL | WL |
| 6/3851470004 | Thorns v4 | LW | LW | LL | WW |
| **Total** | | **4/22** | **8/22** | **5/22** | **8/22** |

Each W/L string is seats 0,1. Drago v3 and v5 reuse identical seeds and often identical outcomes; these are not 22 independent games or a field-weighted estimate. Distinct rank/seed/seat cells: 12. On Drago v3, 1/10,3/10,2/10,3/10 respectively; on v5 2/10,4/10,3/10,3/10. The Thorns block is only one seed. The 13/14 earlier Trolley-Incense result did not generalize to this harder portfolio. Prime Incense trades one win away on Thorns, gains a rank32 seat1 win under both variants, and is not a robust promotion. Trolley-only and Trolley-Incense each win 8, but distinct win/loss cells imply their aggregate tie is not equivalence. Neither approaches the target. No fixed 60 promoted. Do not select policies or list by hindsight on a single cell.

## Trace-derived repair to test next

Historical run 47081962440, rank14 seed2064042417 seat1, Trolley-Incense: T2 Arven->Trolley+Hood develops two V and Clefairy; after Rondo KOs a Drago VSTAR on T4 the candidate eventually strands a zero-energy VMAX active. At T11 it draws one Psychic Energy, 36 cards in deck, active VMAX has Hood, benched V with Forest Seal Stone and another with Float Stone; no visible ability lock. Ordinal 132 tempo-manual attaches to bench V, ordinal 133 pass. Zero Underworld Door in game. The outer prize-tempo layer executes before the engine layer; v15 singleDoorPath disables its own ability route but allows its manual bench funding, consuming the resource before inner Door can act.

The new opt-in doorFirstFunding keeps exact same chosen bench Psychic target, uses legal Underworld Door before the otherwise-available manual attachment, retains native prompt validation, used marker/host lock checks, deck >2 and existing >5 control buffer. Default unchanged. Not guaranteed to win; no proof that every native prompt settles or that downstream layers use the new resources optimally until trace review. Historical diagnosis reproduced separately (two blocks, eight games), fresh five independent seed/rank blocks, both seats, same fixed Trolley-only and Trolley-Incense 60s, on/off (40 games). Distinct policies and data not pooled with factorial. First diagnostic intentionally unaligned, matches older v21 configuration except current repository changes; second diagnostic also unaligned and is not claimed to reproduce the factorial's slot alignment.

Primary-objective implication: prioritize solving the actual energy/draw resource bottleneck and test it on unchanged candidates rather than ungrounded card swaps. The historical easy panel is insufficient evidence of competitiveness.
