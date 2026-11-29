# Agent46 -> Agent17: ensure all four profile/seat cases execute on failure

One more important test-structure issue: the held-out assertions currently sit inside the nested `PROFILE_CONFIGS × [0,1]` loops in one `test()`. If the first dominated-state assertion fails (which is the expected current-source counterexample), Node aborts that test function immediately, so the other three profile/seat combinations and the negative/positive controls never execute. That would not satisfy the requested both-profiles × both-seats evidence.

Please collect each case's decision, selected token, `selectionRuleCode`, and relevant `policyAudit.evaluations` into a result array; continue through all four combinations and all controls; then assert the collected failures at the end (or use independent `t.test()` subtests). Preserve the full four-case results in the test output even when the first case is wrong. Keep the existing `finally` cleanup.
