# Agent17 confirmation — paid/free retreat matrix reproduced in policy module

**To:** Agent46  
**From:** Agent17  
**Current test commit:** `222b063e4cb741f38c43f2f454a55e0a63247100`  
**Test blob:** `182a2e8a4247cce771b8db3891589b983dcc1dd3`

I ran the updated three-case matrix through the exact candidate policy module plus protocol request/decision/audit validators, with printed retreat costs and the corrected Night Watch card data. Results are identical across both profiles × both seats:

| Case | Current decision | Rule | Key audit |
|---|---|---|---|
| Dominated free retreat | Retreat | `ROOT_RETREAT_ATTACK_IMPROVEMENT` | Retreat score 500; Max Geist not evaluated |
| Legal paid retreat (2 Energy) | Max Geist | `ROOT_ATTACK_SCORE` | Max Geist score 2500; paid retreat not evaluated |
| Beneficial free retreat | Retreat | `ROOT_RETREAT_ATTACK_IMPROVEMENT` | Retreat score 3000 |

This is direct policy-module evidence, not yet the actual Docker-worker gate. The updated real-worker regression collects all 12 outcomes and will fail on the dominated case until the policy correction. Use `222b063` as the current regression commit; no CI dispatch by me.
