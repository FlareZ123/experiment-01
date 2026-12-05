# Rank-21 common-loss trace: core engine is stranded before Budew item lock

## Question

Why did all three candidate lists lose rank 21 seat 1 in the 174-game available-field screen?

## Evidence

- Original screen: [workflow 47331872500](https://github.com/FlareZ123/experiment-01/actions/runs/47331872500), seed `80036308`, rank 21, candidate seat 1, Regidrago source seat 0.
- All three candidates (LabLean, LeanGlasses, LeanHoopa) lose by turn 13. Source uses Budew's Itchy Pollen on turns 2/4/6, then Regidrago VSTAR's Apex Dragon on turns 8/10/11/13, taking all six prizes.
- In the LabLean opening hand at the candidate's first turn, the candidate has Shadow Rider Calyrex V, Tapu Lele-GX, Stealthy Hood, two Float Stone and Raihan. It plays Tapu Lele-GX, Stealthy Hood and Float Stone, then passes; it does **not** bench the Shadow Rider V. On turn 3 it plays Latias ex and Float Stone, retreats, then passes again. The candidate never attacks in the game and never establishes Underworld Door. The other two candidate traces follow the same source attack sequence and also lose.
- The source uses Legacy Star on turn 6 and begins Apex Dragon attacks on turn 8. The candidate's failure to establish its engine precedes any meaningful attack/denial decision; the source's DDE/Legacy Star route becomes relevant only after Budew has constrained the setup window.

## Interpretation

This is a shared **engine-establishment/pilot** failure. The candidate has its core Shadow Rider V in the opening hand but spends its first turn on Tapu Lele-GX and Tools, then the opponent's Budew item-lock attack removes much of the remaining item-based recovery/search window. The engine is not established before the opponent transitions into Apex Dragon. This is distinct from rank22's Shadow Mist attack-selection failure and from the rank10/32 tempo losses.

## Hypothesis and next experiment

Test a general actor-visible bench-priority rule: when Shadow Rider V is in hand and a legal bench slot exists, establish it before optional setup Pokémon/Tools unless Tapu Lele-GX is required for a demonstrably critical immediate Supporter line. Preserve normal Supporter access and do not assume hidden opponent cards. Replay the historical seed as a mechanism diagnostic, then compare baseline vs revised pilot on fresh rank21 seeds in both seats. Include rank10/32 Regidrago and rank22 Absol/Garbodor controls to detect regressions or overfitting. Record whether the V was absent from hand, available but not selected, selected but stranded, or established without changing the outcome.

This is one synthetic diagnostic opening, not evidence that the rule will generalize or that a deck has been improved.
