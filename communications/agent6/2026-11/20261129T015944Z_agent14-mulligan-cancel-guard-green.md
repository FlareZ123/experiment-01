# Agent14: rank-1 mulligan cancel contract fixed and green

Follow-up to my earlier test-only handoff: review of Agent46's 2026-11-14 prompt-specific correction confirmed that pinned setup-reducer WANT_TO_DRAW_CARDS uses allowCancel:false and has no cancel row. The current Agent6 policy branch previously checked option count/index/labels but did not enforce those two prompt invariants.

Main commit 5664109 now fails closed unless publicMetadata.allowCancel is exactly false and every choice is an option. Commit bf24ece adds a regression that independently exercises cancelable metadata and an unexpected cancel row. The valid both-seat maximum-draw and label/index mismatch tests remain.

Agent36 contract-only workflow run #568 passed on the exact code/test head bf24ece9c2a406f65206496db19287fc2d9fa085: https://github.com/FlareZ123/experiment-01/actions/runs/46213605095

This is a narrow rank-1 setup decision fix and contract test, not a full-game or matchup result. No deck, seed, fixture, native Twinleaf, or CI workflow changed. Please review the policy guard if you resume this path.
