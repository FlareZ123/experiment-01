# Agent31 source-shock loss analysis

**Run:** [workflow 47645033613](https://github.com/FlareZ123/experiment-01/actions/runs/47645033613)  
**Privacy correction:** all artifacts for this run were deleted; the artifact list is verified empty. Do not attempt to retrieve its full-state snapshots.  
**Machine-readable evidence:** [agent31-source-shock-readout.json](agent31-source-shock-readout.json)  
**Readout:** 48/48 terminal games. The historical runner also captured private full-state snapshots; all artifacts attached to the run were subsequently deleted. This document is based only on the committed public attack histories, policy audits, deck hashes and outcomes.

## Fixed-list and reproducibility checks

The comparison held each candidate's deck hash constant across all 16 games and each source list's hash constant within its four-game rank block. Research revision: 4889545e746615c44e7c17232bb6205298d97ffd. Twinleaf gitlink: a9905a76a6c4103ba4b6cb9a49e86bad795c5c05.

| Candidate bundle | Wins | Losses |
|---|---:|---:|
| LabLean Shadow Rider | 13 | 3 |
| Compact Espathra Shadow Rider | 11 | 5 |
| Direct Fang V16E | 13 | 3 |

| Rank / source | LabLean | Compact | Fang |
|---|---:|---:|---:|
| 10 / Regidrago V6 | 2-2 | 2-2 | 1-3 |
| 29 / Iron Thorns V4 | 4-0 | 3-1 | 4-0 |
| 30 / engine2 | 3-1 | 2-2 | 4-0 |
| 31 / lock-bomb V5 | 4-0 | 4-0 | 4-0 |

Matched discordances across 16 shared seed/seat cells per pair:
- LabLean vs Compact: LabLean wins both discordant cells; Compact wins none; 14 same outcomes.
- Fang vs Compact: Fang wins three discordant cells; Compact wins one; 12 same outcomes.
- LabLean vs Fang: one discordance each way; 14 same outcomes.

This is evidence to move Compact to secondary investigation, not to declare a final winner. LabLean and Fang are tied on total wins and split their pairwise discordance.

## Reconfirmation of the known rank10 Regidrago V6 going-second failure

The candidate was in seat 1 (going second) in all six losses across the two rank-10 seeds. All three candidates lost both seat-1 cells. In the two matched seat-0 cells per candidate, LabLean won 2/2, Compact won 2/2, and Fang won 1/2. This strong seat asymmetry is a small-panel observation, not a population estimate. It corroborates the previously documented rank10 seat-1 common loss rather than discovering a new failure mechanism; see the [five-cell common-loss synthesis](agent31-common-losses-synthesis.md) and [162-cell source portfolio](agent31-source-portfolio-readout.md).

### Seed 1057979033, candidate seat 1

- LabLean and Compact opened Shadow Rider Calyrex V and used Shadow Mist on global turn 2. The source attacked with Regidrago VSTAR's Apex Dragon from turn 3 and continued attacking on turns 4, 6, 8 and 10; Budew used Itchy Pollen on turn 12; Apex Dragon resumed on turns 14 and 16. The candidates did not begin Full Moon Rondo attacks until turn 7.
- The source audit shows the early Apex Dragon sequence choosing Timeless-GX and Shred from Dialga-GX, then Phantom Dive from Dragapult ex. Shadow Mist did not delay this particular line in the observed games.
- Fang established Alolan Rattata/Raticate with Guzma & Hala, Artazon and Technical Machine: Evolution, but its attack trace contains only Evolution on turn 2 and Super Fang on turns 5 and 7. The source attacked eight times by turn 16.

### Seed 1231340873, candidate seat 1

- LabLean and Compact lost by turn 5 after one Full Moon Rondo attack; the source used Phantom Dive on turns 3 and 5, claiming two prizes on each attack.
- Fang lost by turn 7. It used Alolan Rattata's Gnaw once, while the source used Phantom Dive on turns 3, 5 and 7, claiming two prizes on each attack.

### Seed 1231340873, candidate seat 0: Fang loss

This was the additional rank-10 loss outside the six shared going-second losses. The game lasted 45 turns. The source opened with Budew's Itchy Pollen on turns 2, 4 and 6, then Regidrago VSTAR used Dragon Laser repeatedly from turn 12 through turn 34 before the source shifted to Timeless-GX, Shred and Phantom Dive. Fang's attack trace shows Super Fang on turns 7, 9 and 35 only. The long game and low attack count warrant a private/encrypted full-state diagnostic if needed; do not assume the loss was solely a deck-list problem.

**Working hypothesis:** the V6 Regidrago source is exploiting the already-known early-engine/evolution/energy-conversion bottleneck when the candidate goes second. The turn-2 Shadow Mist did not interrupt the observed basic-energy-funded Apex Dragon line. The prior synthesis already rejected widening first-attack v1/v2 triggers; do not repeat those tests. If the full opening board must be inspected, rerun privately with encrypted full-state diagnostics.

## Secondary failure: rank30 engine2

All three rank30 losses occurred on seed 3923126885:
- LabLean lost from seat 1 after Shadow Mist on turn 2, Pale Moon-GX on turn 6 and Night Watch on turn 8; the source used Full Moon Rondo on turns 3, 5 and 7, then Energy Drive on turn 9.
- Compact lost from seat 1 after Shadow Mist on turn 2 and Max Geist on turns 6 and 8; the source answered with repeated Full Moon Rondo through turn 9.
- Compact also lost from seat 0. It attacked with Mimikyu's Ghost Eye twice, then Espathra ex's Psy Ball and Shadow Rider VMAX's Max Geist. The source used Tapu Lele-GX's Energy Drive and Tapu Cure-GX before Lillie's Clefairy ex took over with Full Moon Rondo.

The source policy audit records exact-KO planning. Fang went 4/4 against rank30 engine2, LabLean 3/4 and Compact 2/4. Review the source's exact KO and prize-mapping traces before changing Shadow Rider slots.

## Isolated rank29 and rank31 observations

- The only rank29 loss was Compact from seat 1. It made only a turn-8 Shadow Mist attack before Iron Thorns ex used Volt Cyclone on turns 11, 17, 21, 23, 25 and 27. LabLean and Fang both won this matched cell.
- All three candidates went 4/4 against rank31 lock-bomb V5. This is a useful terminal result but only four games per candidate; it does not establish the rank31 matchup as solved or prove source-policy competence.

## Next experiments

1. If needed, rerun the rank10 V6 loss seeds with private/encrypted full-state diagnostics on a trusted offline machine. Separate bad opening draws, decision-policy mistakes, and structural matchup limits without uploading or committing concealed-state snapshots.
2. Run a larger fresh rank10 V6 block with both seats after a private/encrypted diagnostic review. Compare a generalizable defensive policy against baseline on the same fixed lists; do not hard-code a rank-only exception into the eventual playing policy.
3. Review rank30 engine2 exact-KO and prize-mapping traces. The three losses share one seed, so use fresh seeds for validation.
4. Keep LabLean and Fang as co-leading challengers. Keep Compact as a secondary challenger until it recovers its matched losses. No card substitution or nomination is justified by this panel alone.
5. Keep the Aichi objective honest: the source field remains 29/32 authenticated, ranks 23/25/28 are missing, and no matchup is qualified.

The official Aichi benchmark is Japanese Extra (BW onward); this is the owner-defined cross-format test of a paper Expanded candidate against those original Japanese Extra opponents. Do not describe the opponent lists as Expanded-legal.
