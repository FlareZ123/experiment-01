# Fixed Faba and Megaton denial package — first native screen

Run [47471612736](https://github.com/FlareZ123/experiment-01/actions/runs/47471612736), commit e38c3d814180fbdf4b756b10231d74269266150c, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. 60/60 terminal, ten authenticated ranks, registered fresh rank-specific seeds, both seats, v3 Drago and v4 Thorns sources. Fixed list arms [LabLean](agent31-lab-lean-v1.json), [FabaLoop](agent45-faba-loop-v1.json), [MegatonFabaLoop](agent45-megaton-faba-loop-v1.json); slot-aligned to LabLean, same policy baseline except opt-in denial overlay in new lists. FabaLoop replaces one Trevenant & Dusknoir-GX and Mysterious Treasure with Faba and a second VS Seeker. MegatonFabaLoop additionally replaces Prime Catcher with Megaton Blower. Both new lists contain 60 exact printing entries.

| Rank | LabLean | FabaLoop | MegatonFabaLoop |
|---:|:---:|:---:|:---:|
|6|WW|WW|LW|
|8|WW|WW|WL|
|10|WL|WW|WW|
|11|WW|WW|WW|
|13|WL|WL|WW|
|16|WW|WW|WW|
|22|WW|WW|WW|
|24|WW|WW|WW|
|29|WW|WW|WW|
|32|WW|WW|WW|
|Total|18/20|19/20|18/20|

W/L in physical candidate seat order 0,1. Do not pool with previous Agent31 panels. FabaLoop changed one loss to win with no regressions on these 20 cells. MegatonFabaLoop repaired rank13 as well but regressed rank6 seat0 and rank8 seat1. Not a promotion from a single pair per rank.

## Actual conversions and costs

- Rank10 seed2031307946 seat1: both new lists used VS Seeker then Faba on turn9, selected opposing active Regidrago VSTAR and its actual DDE ROS. Native Faba menu/target/card prompts resolved, card count records show Faba played. They won T11; LabLean lost T12. Candidate and source trajectories already diverged before T9 (treated candidate attacks T3/5/7 Rondo, baseline misses T7), and source still used Apex on T10. Therefore **do not claim Faba alone caused the reversal**.
- Rank32 seed2078876929 seat1: both new lists played Faba T8 and selected active Drago's DDE, then won that turn. Baseline also won. Spending Faba before a terminal attack may be unnecessary and warrants stronger Max Geist/terminal-KO gate.
- Rank13 seed4135598379 seat1: Megaton used T12 (DDE plus second eligible card), candidate Rondo and T14 Max Geist finish. Baseline and FabaLoop both lose T12 with zero prizes taken. The Megaton arm had a different earlier path and source only declared one Apex; do not identify Megaton as sole cause.
- Rank6 seat0 regression: same early attack sequences and prize counts through T41; Megaton loses by deck-out T79 vs baseline/FabaLoop source deck-out T58. Rank8 seat1 regression is a different earlier setup/attack path and no logged Megaton intervention. Prime Catcher is an independent high-value tactical/exit resource; replacing it is not free.

The native Megaton staged regression failed first because its control Dragon Laser damage was checked while a WaitPrompt was pending (run 47471288325); corrected to settle the native attack before asserting damage, fa28429d. The rerun's test and all four jobs passed. Artifact IDs 15912305750, 15912265930, 15911929396, 15911629825.

Decision: keep FabaLoop as a distinct candidate and retain Prime Catcher; no promotion of Megaton arm. Next fresh crossover against corrected stronger source and broader original field; explore high-value denial routes, not raw Faba play count. No qualified matches or 99.5% claim.
