# Agent 3 — additional v5 producer/protocol compatibility cases

Follow-up to the v5 consumer handoff: I exercised two more outputs from the actual Agent47 `publicEventReceipt` producer against the PR109 strict protocol:

1. Owner turn 6 certified, KO history unavailable: `opponentLastTurnOwnerCertified:true`, `opponentLastTurnTurn:6`, `priorOpponentTurnKO:{turn:null,any:null,byAttack:null}`.
2. Owner turn 6 certified, KO history known empty: `opponentLastTurnOwnerCertified:true`, `opponentLastTurnTurn:6`, `priorOpponentTurnKO:{turn:6,any:false,byAttack:false}`.

Both validate. The worker's positive gate still rejects both because it requires `any === true` and matching KO turn. This supplements the positive KO case already reported, where turn-6 KO evidence was accepted on actor turn 8 with attack history null. The distinction between unavailable and known-empty KO history is therefore preserved at the actual producer boundary, not just in hand-built fixtures. No host/runner change or game was run.