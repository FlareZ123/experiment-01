# Resource runway: first result and causal correction

[Native run 47600770071](https://github.com/FlareZ123/experiment-01/actions/runs/47600770071), commit 3a0fd04e093327be0c1dc613684b799f8f1668b0, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. All 90 cells terminal, no unresolved. Artifact 15966404145 (runway-readout), full diagnostic traces artifact 15966557750.

| Fixed deck / policy | Historical rank 2 | Fresh (16 games) | Fresh paired L→W/W→L | Custom intervention count |
|---|---:|---:|---:|---:|
| LabLean | 1/2 | 13/16 | — | 0 |
| LabLean + runway | 1/2 | 13/16 | 0/0 | 0 |
| Karen | 2/2 | 12/16 | 0/1 | 0 |
| Karen + runway | 2/2 | 12/16 | 0/1 | 0 |
| Brock + runway | 2/2 | 13/16 | 0/0 | 0 |

Do not promote. Karen and Brock were actually played by generic policy in the recovered rank-2 game; no custom runway intents and no same-list policy effect. The historical change does not establish that the replacements are better. Fresh common losses rank 10 seed936489211 seat0 and rank32 seed1932599741 both seats; Karen additional regression rank10 seed1630325987 seat0. All fresh blocks from rank2/3/6/10/15/32 as registered. Baseline 14/18 overall vs 14/18 Karen and 15/18 Brock, exploratory only.

## Actual failure trace and corrective policy

Rank2 seed731703253 seat0 exact baseline reproduction. At T4 root 78 retreat into two-Psychic Mimikyu PAL, ready Ghost Eye vs Lillipup CEC; root79 Prime Catcher; opponent Bunnelby selected at80, unfunded T&D promoted at81; root82 pass. No attacks until T12; four turns lost to self-stranding. At T20 root246 Arven with deck stock1; search resolves stock0; root250 Max Geist KO Pidgeotto; own prize1 remaining, opponent T21 passes, lose at T22 mandatory draw. No legal runway Supporter held at that point. The counterfactual is actionable on original 60: decline stranding switch and/or unnecessary last-card search to take currently available estimated KO. Neither uses rank, seed or hidden cards. New factorial isolates switch and stock guard. No guarantee that replay wins; re-evaluate actual outcomes and activation. Human trace offline only; live policy does not inspect hidden identities.
