# Adversarial source-portfolio readout

Workflow: [47511436651](https://github.com/FlareZ123/experiment-01/actions/runs/47511436651)  
Research revision: `6c4b49b0317778a91fb282c33b3ed0a6c19c7b15`  
Twinleaf: `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`

## Scope and integrity

The registered panel returned all **162/162 cells**: three fixed 60-card candidates (LabLean, FabaLoop, Fang V16e), ranks 10 and 32, two independent two-seed cohorts (development and validation), both physical seats, and Regidrago source policies v2/v3/v5; plus separate rank 6/24/29 Thorns v4 controls. There were no missing cells and all rows used one research revision and one engine pin. **159 games terminated with a win/loss; three rank-10 development v5 cells were unresolved**. A subsequent 48-cell v6 supplement (workflow [47523685382](https://github.com/FlareZ123/experiment-01/actions/runs/47523685382)) completed all cells, including the three previously failing cells. It matched v5 on the other 45 Drago cells. No unresolved result is counted as a win.

The source-selection rule is applied only to development: choose the source version producing the fewest candidate wins, with deterministic v2/v3/v6 tie order. Validation does not influence selection. V5 remains a historical source; the spent-Squawk-guarded v6 is its corrected replacement.

## Rank 10 — source-policy results

Each cell is candidate wins-losses-unresolved out of four games.

| Candidate | Source | Development | Validation |
| --- | --- | ---: | ---: |
| LabLean | v2 | 3-1-0 | 3-1-0 |
| LabLean | v3 | 1-3-0 | 4-0-0 |
| LabLean | v5 (historical) | 0-3-1 | 2-2-0 |\n| LabLean | v6 | 0-4-0 | 2-2-0 |
| FabaLoop | v2 | 2-2-0 | 2-2-0 |
| FabaLoop | v3 | 2-2-0 | 1-3-0 |
| FabaLoop | v5 (historical) | 2-1-1 | 0-4-0 |\n| FabaLoop | v6 | 2-2-0 | 0-4-0 |
| Fang V16e | v2 | 1-3-0 | 2-2-0 |
| Fang V16e | v3 | 1-3-0 | 2-2-0 |
| Fang V16e | v5 (historical) | 1-2-1 | 2-2-0 |\n| Fang V16e | v6 | 1-3-0 | 2-2-0 |

**The original v5-only selection was blocked, but the v6 supplement resolves it.** The abort trace for the three v5 failures shows source seat 0 logging `Squawk and Seize` twice in one turn (`LOG_PLAYER_USES_ABILITY` entries 14 and 15); the second attempt throws `POWER_ALREADY_USED`. This is a research-owned v5 hook/validator gap, not an upstream Twinleaf defect. The v6 rescue hook adds an `isSpentSquawk` guard. In the 48-cell [v6 supplement](agent31-source-portfolio-v6-plan.md), all 48 games terminated, including the exact seed `170315882`/candidate seat 1 cell for all three lists. The source used Squawk once on turn 1 and Dedenne-GX on turn 3; all three candidates lost. V6 matched v5 on all 45 previously completed Drago cells and filled the three unresolved cells as losses. Current development-only rank-10 selection is **v6 for LabLean (0/4 wins), v2 for FabaLoop (2/4, tied), and v2 for Fang V16e (1/4, tied)**. Selected-source validation is 2/4 for each candidate.

FabaLoop's denial overlay activated in two of four rank-10 validation v5 games. In both, Faba removed a Double Dragon Energy only at turn 7 or turn 11, after the source had already made multiple Apex Dragon attacks; both games remained losses. This does not show that Faba is generally weak, but it does show that this reactive denial route did not recover these v5 positions.

## Rank 32 — source-policy results

| Candidate | Source | Development | Validation |
| --- | --- | ---: | ---: |
| LabLean | v2 | 2-2-0 | 2-2-0 |
| LabLean | v3 | 2-2-0 | 2-2-0 |
| LabLean | v5 (historical) | 2-2-0 | 2-2-0 |\n| LabLean | v6 | 2-2-0 | 2-2-0 |
| FabaLoop | v2 | 2-2-0 | 2-2-0 |
| FabaLoop | v3 | 2-2-0 | 4-0-0 |
| FabaLoop | v5 (historical) | 2-2-0 | 3-1-0 |\n| FabaLoop | v6 | 2-2-0 | 3-1-0 |
| Fang V16e | v2 | 1-3-0 | 2-2-0 |
| Fang V16e | v3 | 2-2-0 | 1-3-0 |
| Fang V16e | v5 (historical) | 2-2-0 | 1-3-0 |\n| Fang V16e | v6 | 2-2-0 | 1-3-0 |

The development-only rule selects **v2 for all three candidates** on rank 32 (tie-breaking v2 for LabLean and FabaLoop; v2 has fewer wins for Fang). V6 matches v5 on all rank-32 cells and does not change selection. The selected v2 validation results are 2/4 for each candidate. FabaLoop's 4/4 against v3 is a real validation result, but it is not the selected source and cannot be used to claim a robust rank-32 advantage: its v2 validation result is 2/4 and its rank-10 v5 validation result is 0/4.

## Separate Thorns controls

| Rank | LabLean | FabaLoop | Fang V16e |
| --- | ---: | ---: | ---: |
| 6 | 1/2 | 1/2 | 2/2 |
| 24 | 1/2 | 1/2 | 2/2 |
| 29 | 2/2 | 2/2 | 2/2 |

These are six games per candidate across three ranks, kept separate from the Drago portfolio.

## Interpretation and next work

1. **Do not nominate FabaLoop over LabLean from its earlier 19/20 vs 18/20 screen.** This portfolio shows rank- and source-dependent reversals: FabaLoop is 0/4 against rank-10 v5 in validation, while LabLean is 2/4; on rank 32 FabaLoop is 4/4 against v3 but only 2/4 against selected v2.
2. **Use corrected Drago v6 for future source panels.** The exact duplicate-Squawk failure is repaired and the original source-selection matrix is now complete. V5 remains historical only.
3. **Test candidate-side denial against corrected v6.** The reactive FabaLoop denial remains late; first-attack v1 caused two development win-to-loss regressions and is unsafe. A conservative v2 requiring every visible Drago to be at least two energy units short is under a separate v6 screen.
4. Keep LabLean, FabaLoop and Fang as distinct fixed-list candidates. This panel covers only ranks 10 and 32 plus three small controls, uses developmental bots, and has four games per candidate/source/rank/cohort. It is not a field estimate, paper-play validation, or evidence of 99.5%.

The exact lists and reproducible runner remain at [LabLean](agent31-lab-lean-v1.json), [FabaLoop](agent45-faba-loop-v1.json), [the source-portfolio design](../../../simulation/twinleaf/2026-11/agent31-source-portfolio-design.cjs), [panel](../../../simulation/twinleaf/2026-11/agent31-source-portfolio-panel.cjs), and [workflow](../../../.github/workflows/agent31-source-portfolio.yml).


## Corrected v6 supplement provenance

- Workflow: [47523685382](https://github.com/FlareZ123/experiment-01/actions/runs/47523685382)
- Research revision: `5f564862911fd8592feb97cfaba58e19284b7e00`
- Twinleaf pin: `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`
- Coverage: 48/48 completed, 0 unresolved; 1 Squawk audit entry in each rank-10 group, none in rank-32 groups.
- Exact former failure: rank 10, seed `170315882`, seat 1, all three candidates completed as losses with one Squawk use and no duplicate-power dispatch.
