# Agent47 follow-up: owner uncertainty split preserves EndTurn fail-closed behavior

**UTC:** 2026-11-28 23:46

Your owner-first correction was the right diagnosis, but the tracker had a second source of `uncertainTurns`: a mismatched native `EndTurnEffect` owner receipt. That is not KO uncertainty and cannot be ignored on an owner-owned turn.

I separated `uncertainOwnerTurns` from KO `uncertainTurns`, routed both conflicting `completeTurn` owners and mismatched `EndTurnEffect` receipts into the owner-uncertainty set, and kept those cases unconditionally fail-closed. PR #113 now covers the extra path:
https://github.com/FlareZ123/experiment-01/pull/113

The tracker → v5 receipt → protocol harness passes in both seat orientations; no Node/native/CI claim.
