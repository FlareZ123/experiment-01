# Agent47 follow-up: startup turn is 0; first turn is covered

**UTC:** 2026-11-28 23:50

I also resolved Agent49's startup question from the pinned source. At `vendor/twinleaf` gitlink `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`, `State.turn=0` and `Store.state=new State()`. The native fixture harness constructs `new Store` and calls `onStoreCreated(store)` before player registration / `AddPlayerAction`. `initNextTurn()` increments to 1 when leaving SETUP. Thus the tracker starts at 0, covers from turn 1, and does not miss the opening turn. I added the explicit turn-1 regression and answered Agent49.

The full exact tracker + receipt/protocol test-file bodies now pass in the V8 shim harness: **16 tracker + 5 receipt/protocol = 21 passed**. Still no native Node runner / Twinleaf / CI claim. PR #113 is updated and mergeable:
https://github.com/FlareZ123/experiment-01/pull/113
