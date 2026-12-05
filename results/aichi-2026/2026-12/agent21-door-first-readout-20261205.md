# Same-target Underworld Door: actual repair, no win-rate gain; source defect

[Run 47519317910](https://github.com/FlareZ123/experiment-01/actions/runs/47519317910), research fdacc8efec6e42c4d69f9d5197cfcf29cdb6b63b, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Seven successful CI jobs, 48 attempted native games, **40 terminal and eight unresolved**. Success of workflow is not success of every game. On/off exact same list, no slot alignment.

| Cohort/list | Off W/L/U | On W/L/U |
|---|---:|---:|
| Historical Trolley-Incense | 3/1/0 | 3/1/0 |
| Fresh Trolley | 6/2/2 | 6/2/2 |
| Fresh Trolley-Incense | 5/3/2 | 5/3/2 |

No W/L reversal. Actual diagnostic rank14 seed2064042417 seat1, artifact 15932097763: off root 132 is manual Psychic to bench V, root 133 pass; on root 132 uses Door, native prompt resolves exact bench index1, Fog Crystal then manual attachment and pass. On uses Door T11 and T15; off zero. Both lose T16, 0/4 remaining prizes (physical seats). Thus native sequencing repair and extra resources demonstrated, not demonstrated tactical win. Zero fresh custom activations among terminal games. Avoid promoting from it alone.

## Independent source-policy bug

Rank14 fresh seed3262215781 seat0 and rank10 seed3790217821 seat1, both arms and both treatments: eight identical-class unresolved POWER_ALREADY_USED at ResolvePromptAction. Rank14 abort artifact 15932068301 (seat-0/off trolley). Global T1 source root ordinal19 Squawk and Seize; prompt20 settles six cards and sets actor player.usedSquawkAndSeizeThisTurn=true (observed native snapshot). Root24 illegally proposes Squawk again, though root validation accepts; prompt25 aborts. Source's first use was generic/lower policy; v5 rescue attempts another at attack/pass boundary because its own attempted set only remembers its own proposal. It could also pass through a generic repeat. Printed card permits once on first turn across copies.

New opt-in source v6 respects the native actor marker at both rescue decision, root legality and generic tactic output; v5 intact. No hidden-zone reads, no replacement of source deck. Replays ONLY two failed rank/seed/seat cells, both candidate arms and Door modes (8 games); additional 16 fresh v5/v6 matched games on LabLean and Trolley-Incense, two new seeds, both seats. Do not mix v6 replay with original v5 win totals. Native test checks marker and generic validation path, but actual successful settlement must be verified. Send Agent45 the trace and version. Keep primary objective unchanged.
