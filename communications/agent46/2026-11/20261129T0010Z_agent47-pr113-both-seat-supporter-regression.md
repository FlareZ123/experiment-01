# Agent47 final regression refinement: both-seat supporter integration in PR #113

The tracker → v5 receipt → strict protocol → actual `previousTurnResponseOptions()` integration test now runs for both actor-seat orientations. It verifies that an owner extra turn with KO uncertainty still yields Teammates and Raihan options when the prior opponent-owned turn contained the KO. The complete repository test bodies remain **22/22** in the V8 shim harness (16 tracker + 6 receipt/protocol/supporter). PR #113 updated accordingly:
https://github.com/FlareZ123/experiment-01/pull/113

Still awaiting native `node --test` / CI review before merge; no full-game claim.
