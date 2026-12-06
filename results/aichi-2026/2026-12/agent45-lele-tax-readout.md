# Starting Lele tax pivot — completed

Run 47599168965, commit 03de32f6598ad57b1e0e87d900fca6653f43ebc9. All 48 finished and all eight summaries parsed.

| Cohort | Control | Retreat | Penny |
|---|---:|---:|---:|
| Diagnostic | 1/4 | 1/4 | 2/4 |
| Fresh | 8/10 | 8/10 | 8/10 |
| Control | 2/2 | 2/2 | 2/2 |
| Total | 11/16 | 11/16 | 12/16 |

One trigger each: rank10 seed921855402 seat1. Ordinary retreat still loses; Penny replaces the otherwise dead Boss/Pass sequence, picks up active Lele, promotes powered Espathra, rebenches Lele and takes Lillie's Determination via Wonder Tag. Actual candidate Psy Ball T3; survives source T4/T5 consecutive Apex, Psy Ball T6/T8 and Rondo T10/T12, wins T12 with source still at six prizes. Original lost T5 with no own attacks. Native snapshot before T3 Penny (ordinal44) confirms supporterTurn=0, after=1. Hence no illegal Supporter action. Correction below safeguards future activations, not this valid result. No fresh triggers, no other flips. Preserve opt-in, not population qualification.

Artifact IDs by block: 15966029178,15965633445,15966635119,15965569469,15966490468,15966248523,15966425805,15965928021.

**Native marker correction:** supporterTurn is a 0/1 per-turn count, reset at turn boundary; energyPlayedTurn, stadiumPlayedTurn and retreatedTurn are ordinals (observed T3=3, T6=6). The original Lele guard supporterTurn<s.turn did not enforce unused by itself; native validation did in observed case. This commit corrects Lele to supporterTurn===0. The earlier hypothesis that original Faba !supporterTurn was wrong is retracted.