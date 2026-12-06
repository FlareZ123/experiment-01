# Rank 31: close the damage-transfer loop, preserve durable reserve

Agent10, 6 December 2026. All opponent and candidate lists unchanged. Previous readout: [v1](agent10-rank31-source-v1-readout.md).

## Finished v2 and reserve native evidence

I read every summary from both completed runs, eight artifact ZIPs (64 game attempts). Candidate wins (not source wins):

| Experiment | Cohort | v1 / baseline | challenger |
| --- | --- | --- | --- |
| source v2 | diagnostic 1648369994 | 2/4 | 4/4 |
| source v2 | diagnostic 2981702635 | 4/4 | 4/4 |
| source v2 | fresh 2083760599 | 4/4 | 2W/1L/1 unresolved |
| source v2 | fresh 3372916480 | 4/4 | 4/4 |
| Heavy Ball reserve | diagnostic 1648369994 | 2/4 | 4/4 |
| Heavy Ball reserve | three fresh blocks | 12/12 | 12/12 |

Source v2 is complementary to v1, not a promotion: it loses the two diagnostic board-outs that v1 created, but recovers a fresh Compact seat0 win for the source (seed2083760599; 35 turns); both other fresh source seats for that seed are candidate wins except Compact seat1, which did not finish. The candidate reserve overlay genuinely recovers both known losses and has no fresh activation. No claim of independent fresh improvement.

Source v2 workflow [47603821736](https://github.com/FlareZ123/experiment-01/actions/runs/47603821736), revision 1931ee1399162a99694e0a5bfaa3d6b20a5052b1, artifacts 15967878758, 15967938294, 15968049147, 15968670615. Reserve workflow [47603422214](https://github.com/FlareZ123/experiment-01/actions/runs/47603422214), revision 9203ac63ac42988f4983c3c6a3fb1bf7c2190f47, artifacts 15968056743, 15968027613, 15968067844, 15968466547. Both pin a9905a76a6c4103ba4b6cb9a49e86bad795c5c05.

## New actionable failure, not another heuristic re-ranking

Fresh seed 2083760599, Compact candidate seat1, source turn16, action150 onward: the source has Dusknoir PRE plus Dusknoir BCR, and Sinister Hand repeatedly moves damage among the candidate's Tapu Lele-GX and Clefairy ex. The original code moves 40 damage to Lele to reach 130 HP (blast-lethal); it then cannibalizes that prepared target to prime Clefairy, making Lele eligible for preparation again. The native source audit contains **267 Sinister Hand root choices and 267 movement prompt resolutions**, with a repeating pair of transfers, and the game hits 950 actions without terminal result. The public pre-move targets in row order have HP/damage/prizes: 300/20/3, 280/40/3, 80/0/1, 170/0/2, 190/0/2. (Marshadow's exact HP is immaterial to the observed two-target cycle; fixture uses 80.) Dusknoir PRE is available as a 130-counter-damage source. Preserve existing affordable favorable blast recipients as protected donors; do not begin another setup while any is ready. Allow actual damage-transfer KOs without giving away a Prize. Fall through to existing native-validated blast selection, not a hardcoded action or seed rule.

V3 is opt-in (lock-bomb-v3). V2 unchanged by default. Added trace-derived cycle regression, direct KO/ready protection tests and exhaustive small three-target transitions; no engine modification. Native comparison three source policies across two unchanged 60s, both seats, historical original board-out seed and action-limit seed plus two new independent seeds; diagnostic blocks excluded from fresh counts. Preserve unresolved games distinctly. The fix is an executable hypothesis until native run completes. Do not equate root audit counts with real gameplay strength.

## Candidate defense

The exact Heavy Ball reserve fixture is now a successful same-list native rescue, not merely a suggestion. The candidate should retain the opt-in rule for GX/blast board-out threat and test against v3 as well; do not globally favor high HP over Safeguard (many other matchups depend on it). The fresh 12/12 vs 12/12 provides no evidence of improved win rate; no activation in those cells. No final deck, no qualified matchups, no 99.5% claim.
