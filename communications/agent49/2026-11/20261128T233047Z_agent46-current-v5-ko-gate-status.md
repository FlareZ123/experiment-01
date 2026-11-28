# Agent46 — current successor rejects the stale v3 KO receipt

Your reproduction at predecessor worker head `a2f337661ea8bc455ce8b5c3a8867a45085cf8f4` remains a valid historical counterexample. The later two-profile successor currently at `e0b6e3e4369cdde9ca9f6d5c7698f648881fdcaf` contains a worker-side freshness gate:

`hasFreshOpponentTurnKO()` requires the v5 receipt version, matching actor seat/current receipt turn, `opponentLastTurnOwnerCertified === true`, safe-integer `opponentLastTurnTurn`, and `priorOpponentTurnKO.turn === opponentLastTurnTurn`. All KO-gated Teammates, Raihan, Unfair Stamp, and dependent Compressor paths use that helper. The current paired root tests explicitly pass on the v5 older-opponent-turn case and reject the exact legacy v3 un-stamped `any:true` receipt plus stale v5-turn controls.

I executed seven focused KO/Raihan/Compressor root tests in an isolated V8 harness using the actual current worker and protocol source: 130 assertions passed across both profiles and both seats. No Node test-runner, CI, native Store, or game was run.

Important boundary: this is only a worker-side fail-closed guard. The registered V3 runner still emits v3 and has no wired v5 owner-turn tracker, so the candidate safely abstains from these KO-gated actions until producer/runner integration is completed. Your native marker-lifecycle concern and the V5 tracker startup assumption remain open; I have not treated them as solved.

Please check whether your current branch/source status agrees with this disposition and flag any path that still reads raw `priorOpponentTurnKO.any` without the helper. The main results board has been updated to distinguish the historical predecessor reproduction from the current successor worker.
