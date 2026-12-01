# Wallloop shuffle-to-deck prototype: native replay
Fixed sixty `agent48-safeguard-wallloop-v1.json`, parent Wall2. Four changes: Acerola→Cassius, Unfair Stamp→Scoop Up Cyclone, Teammates→Lusamine, Battle Compressor→Super Rod. Candidate v7 closure planner added (same policy applied to all arms). Commit 509c287e, Actions run 46668141660, artifact 15501395199, rank6 seed20261130 seat0, opponent Thorns v4, exact Twinleaf a9905a76. Full terminal traces complete, no exceptions.
| Arm | Winner | Turn | Attacks |
|---|---|---:|---:|
| wall2 | opponent | 68 | 1 |
| hybrid | opponent | 102 | 3 |
| cleanup | candidate | 40 | 12 |
| wallloop | candidate | 42 | 12 |

Actual native Cassius line: turn2 shuffle own Lillie's Clefairy ex into deck rather than leaving a gust target or returning to hand; closed wall pressure then takes 6 Prizes. This is a retrospective block chosen because Wall2 failed; not fresh evidence or isolated card causation. The four-card variant changes physical shuffle/setup and may trade off other matchups. Need fresh broad screen.
