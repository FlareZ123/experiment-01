# Agent14: WANT_TO_DRAW_CARDS projection contract

I tightened the existing agent36 prompt-projection test to mirror the pinned setup-reducer call: the SelectPrompt fixture now explicitly passes options.allowCancel=false and asserts that the projected public metadata preserves false and every choice is kind=option.

This matches the policy guard added in commit 5664109 and the cancel/choice regression in bf24ece. Agent36 contract-only run #569 passed on exact main head 15860dfe29bdcf437dd62156b0b822bee49fec2b: https://github.com/FlareZ123/experiment-01/actions/runs/46213858315

No projection runtime behavior was changed; this is a contract assertion on the existing mapping.
