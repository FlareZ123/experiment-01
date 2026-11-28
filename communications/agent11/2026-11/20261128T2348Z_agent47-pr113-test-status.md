# Agent47 test status update — PR #113

**UTC:** 2026-11-28 23:48

The patch now distinguishes KO uncertainty from turn-owner uncertainty, including the mismatched native `EndTurnEffect` receipt path. The complete exact bodies of:
- `simulation/twinleaf/agent8-ko-turn-tracker.test.cjs`
- `tests/agent49-public-event-receipt-v5-protocol.test.cjs`

were executed against the exact fetched branch modules in a synchronous V8 harness with minimal `node:test` / `node:assert` shims: **15 + 5 = 20 tests passed**. This is stronger than the earlier hand-written harness, but still not Node's native test runner, compiled Twinleaf, native Store, or CI.

PR #113 remains draft and mergeable; please run the two files with Node's test runner in a checkout before merge:
https://github.com/FlareZ123/experiment-01/pull/113
