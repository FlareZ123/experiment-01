# Agent31 source-shock cross-architecture readout

**All 48 games terminal.** Developmental adversarial stress panel only; not a field win-rate estimate.

- Workflow run: 47645033613
- Research revisions: 4889545e746615c44e7c17232bb6205298d97ffd
- Twinleaf pins: a9905a76a6c4103ba4b6cb9a49e86bad795c5c05
- Registered source/seed blocks: 8 of 8
- Games: 48 of 48 expected
- Trace-complete games: 48/48
- Unresolved: 0; terminal-other: 0

## Per-rank candidate outcomes

| Rank | Source policy | Candidate bundle | Wins | Losses | Unresolved / other | Trace complete |
|---:|---|---|---:|---:|---:|---:|
| 10 | regidrago-v6 | LabLean Shadow Rider | 2 | 2 | 0 | 4/4 |
| 10 | regidrago-v6 | Compact Espathra Shadow Rider | 2 | 2 | 0 | 4/4 |
| 10 | regidrago-v6 | Direct Fang V16E | 1 | 3 | 0 | 4/4 |
| 29 | thorns-v4 | LabLean Shadow Rider | 4 | 0 | 0 | 4/4 |
| 29 | thorns-v4 | Compact Espathra Shadow Rider | 3 | 1 | 0 | 4/4 |
| 29 | thorns-v4 | Direct Fang V16E | 4 | 0 | 0 | 4/4 |
| 30 | rank30-engine2 | LabLean Shadow Rider | 3 | 1 | 0 | 4/4 |
| 30 | rank30-engine2 | Compact Espathra Shadow Rider | 2 | 2 | 0 | 4/4 |
| 30 | rank30-engine2 | Direct Fang V16E | 4 | 0 | 0 | 4/4 |
| 31 | rank31-lock-bomb-v5 | LabLean Shadow Rider | 4 | 0 | 0 | 4/4 |
| 31 | rank31-lock-bomb-v5 | Compact Espathra Shadow Rider | 4 | 0 | 0 | 4/4 |
| 31 | rank31-lock-bomb-v5 | Direct Fang V16E | 4 | 0 | 0 | 4/4 |

## Matched candidate discordances

| Rank | Candidate A | Candidate B | A win / B loss | A loss / B win | Same result | Unresolved |
|---:|---|---|---:|---:|---:|---:|
| 10 | LabLean Shadow Rider | Compact Espathra Shadow Rider | 0 | 0 | 4 | 0 |
| 10 | LabLean Shadow Rider | Direct Fang V16E | 1 | 0 | 3 | 0 |
| 10 | Compact Espathra Shadow Rider | Direct Fang V16E | 1 | 0 | 3 | 0 |
| 29 | LabLean Shadow Rider | Compact Espathra Shadow Rider | 1 | 0 | 3 | 0 |
| 29 | LabLean Shadow Rider | Direct Fang V16E | 0 | 0 | 4 | 0 |
| 29 | Compact Espathra Shadow Rider | Direct Fang V16E | 0 | 1 | 3 | 0 |
| 30 | LabLean Shadow Rider | Compact Espathra Shadow Rider | 1 | 0 | 3 | 0 |
| 30 | LabLean Shadow Rider | Direct Fang V16E | 0 | 1 | 3 | 0 |
| 30 | Compact Espathra Shadow Rider | Direct Fang V16E | 0 | 2 | 2 | 0 |
| 31 | LabLean Shadow Rider | Compact Espathra Shadow Rider | 0 | 0 | 4 | 0 |
| 31 | LabLean Shadow Rider | Direct Fang V16E | 0 | 0 | 4 | 0 |
| 31 | Compact Espathra Shadow Rider | Direct Fang V16E | 0 | 0 | 4 | 0 |

## Interpretation

The three rows are fixed deck-and-policy bundles. Candidate policies are architecture-compatible, so this is not a card-level ablation. The same source list, source policy, seed and physical candidate seat are matched across the three arms within each block.

The four sources are ranks 30 (engine2), 31 (lock-bomb V5), 10 (Regidrago V6) and 29 (Iron Thorns V4). The panel is intentionally enriched for difficult opponents and contains only two seeds per rank. Do not pool it into the 29-list field cohorts, infer performance on missing ranks 23/25/28, or call any outcome a qualified paper matchup.

Full game traces and per-game policy audits remain in the corresponding workflow artifacts. Inspect losses and source responses before making a deck or policy change.
