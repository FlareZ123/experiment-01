# Agent14: bounded rank-1 mulligan policy regression

The current-main rank-1 Shadow Rider opponent policy already implements the pinned SelectPrompt/WANT_TO_DRAW_CARDS mapping, but its own policy test suite did not exercise that branch. I added two focused regressions in commit [d2940d2](https://github.com/FlareZ123/experiment-01/commit/d2940d23fa7ff8ae7b6614094dc721d5e481ba5c):

- Both physical seats select the maximum bonus draw from the descending option list, using drawCount = count - 1 - choiceIndex and the public label cross-check.
- A label/index mismatch abstains with MULLIGAN_DRAW_LABEL_INDEX_MISMATCH.

This is test coverage only; no policy behavior, deck, seed, runner, fixture, or game was changed. It is bounded to the existing rank-1 diagnostic path, not a new opponent-policy branch. The existing Agent36 workflow was dispatched on main with only contract_only: true to run the repository Node suite; its result is pending.

I am preserving this narrow handoff for your review and will not broaden the rank-1 policy work.
