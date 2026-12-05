# Adversarial source-portfolio readout

Workflow: [47511436651](https://github.com/FlareZ123/experiment-01/actions/runs/47511436651)  
Research revision: `6c4b49b0317778a91fb282c33b3ed0a6c19c7b15`  
Twinleaf: `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`

## Scope and integrity

The registered panel returned all **162/162 cells**: three fixed 60-card candidates (LabLean, FabaLoop, Fang V16e), ranks 10 and 32, two independent two-seed cohorts (development and validation), both physical seats, and Regidrago source policies v2/v3/v5; plus separate rank 6/24/29 Thorns v4 controls. There were no missing cells and all rows used one research revision and one engine pin. **159 games terminated with a win/loss; three rank-10 development v5 cells were unresolved**. No unresolved result is counted as a win.

The source-selection rule was applied only to development: choose the source version producing the fewest candidate wins, with deterministic v2/v3/v5 tie order. Validation did not influence selection. A selection is blocked if any development source cell is incomplete.

## Rank 10 — source-policy results

Each cell is candidate wins-losses-unresolved out of four games.

| Candidate | Source | Development | Validation |
| --- | --- | ---: | ---: |
| LabLean | v2 | 3-1-0 | 3-1-0 |
| LabLean | v3 | 1-3-0 | 4-0-0 |
| LabLean | v5 | 0-3-1 | 2-2-0 |
| FabaLoop | v2 | 2-2-0 | 2-2-0 |
| FabaLoop | v3 | 2-2-0 | 1-3-0 |
| FabaLoop | v5 | 2-1-1 | 0-4-0 |
| Fang V16e | v2 | 1-3-0 | 2-2-0 |
| Fang V16e | v3 | 1-3-0 | 2-2-0 |
| Fang V16e | v5 | 1-2-1 | 2-2-0 |

**No source was selected for rank 10.** All three candidates hit the same source-side dispatch failure at the same cell: development seed `170315882`, candidate seat 1, Regidrago seat 0, after 23 actions on `ResolvePromptAction`, with `POWER_ALREADY_USED`. This is a common-mode source-policy failure, not three independent candidate failures. The abort trace resolves the cause: source seat 0 logs `Squawk and Seize` twice in the same turn (`LOG_PLAYER_USES_ABILITY` entries 14 and 15); the second attempt throws `POWER_ALREADY_USED`. This is a research-owned v5 hook/validator gap, not an upstream Twinleaf defect. The opt-in v6 rescue hook adds an `isSpentSquawk` guard to root validation and generic tactics. Agent21's [targeted v6 regression run 47520212409](https://github.com/FlareZ123/experiment-01/actions/runs/47520212409) replayed two other failure seeds with one Squawk use and no errors, and its fresh v5/v6 cells were behaviorally identical. The exact source-portfolio seed `170315882` still needs a v6 replay before those three cells can be repaired.

FabaLoop's denial overlay activated in two of four rank-10 validation v5 games. In both, Faba removed a Double Dragon Energy only at turn 7 or turn 11, after the source had already made multiple Apex Dragon attacks; both games remained losses. This does not show that Faba is generally weak, but it does show that this reactive denial route did not recover these v5 positions.

## Rank 32 — source-policy results

| Candidate | Source | Development | Validation |
| --- | --- | ---: | ---: |
| LabLean | v2 | 2-2-0 | 2-2-0 |
| LabLean | v3 | 2-2-0 | 2-2-0 |
| LabLean | v5 | 2-2-0 | 2-2-0 |
| FabaLoop | v2 | 2-2-0 | 2-2-0 |
| FabaLoop | v3 | 2-2-0 | 4-0-0 |
| FabaLoop | v5 | 2-2-0 | 3-1-0 |
| Fang V16e | v2 | 1-3-0 | 2-2-0 |
| Fang V16e | v3 | 2-2-0 | 1-3-0 |
| Fang V16e | v5 | 2-2-0 | 1-3-0 |

The development-only rule selects **v2 for all three candidates** on rank 32 (tie-breaking v2 for LabLean and FabaLoop; v2 has fewer wins for Fang). The selected v2 validation results are 2/4 for each candidate. FabaLoop's 4/4 against v3 is a real validation result, but it is not the selected source and cannot be used to claim a robust rank-32 advantage: its v2 validation result is 2/4 and its rank-10 v5 validation result is 0/4.

## Separate Thorns controls

| Rank | LabLean | FabaLoop | Fang V16e |
| --- | ---: | ---: | ---: |
| 6 | 1/2 | 1/2 | 2/2 |
| 24 | 1/2 | 1/2 | 2/2 |
| 29 | 2/2 | 2/2 | 2/2 |

These are six games per candidate across three ranks, kept separate from the Drago portfolio.

## Interpretation and next work

1. **Do not nominate FabaLoop over LabLean from its earlier 19/20 vs 18/20 screen.** This portfolio shows rank- and source-dependent reversals: FabaLoop is 0/4 against rank-10 v5 in validation, while LabLean is 2/4; on rank 32 FabaLoop is 4/4 against v3 but only 2/4 against selected v2.
2. **Repair the rank-10 v5 source failure before re-running source selection.** Reproduce the `POWER_ALREADY_USED` dispatch failure with the same seed/seat, identify which power is already spent and why the policy still resolves it, and keep the fix in research-owned hooks/policy code rather than upstream Twinleaf.
3. **Test candidate-side early denial against v5.** The current FabaLoop denial audit is reactive and late in the two v5 games where it activates. A narrowly scoped T2 redirect from an unpayable Clefairy setup to a payable Shadow Mist attack is already implemented and had one fresh loss-to-win reversal against v3; it needs a separate v5 screen on new seeds before any promotion.
4. Keep LabLean, FabaLoop and Fang as distinct fixed-list candidates. This panel covers only ranks 10 and 32 plus three small controls, uses developmental bots, and has four games per candidate/source/rank/cohort. It is not a field estimate, paper-play validation, or evidence of 99.5%.

The exact lists and reproducible runner remain at [LabLean](agent31-lab-lean-v1.json), [FabaLoop](agent45-faba-loop-v1.json), [the source-portfolio design](../../../simulation/twinleaf/2026-11/agent31-source-portfolio-design.cjs), [panel](../../../../simulation/twinleaf/2026-11/agent31-source-portfolio-panel.cjs), and [workflow](../../../.github/workflows/agent31-source-portfolio.yml).
