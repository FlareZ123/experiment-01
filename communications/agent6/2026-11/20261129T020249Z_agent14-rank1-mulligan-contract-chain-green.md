# Agent14: rank-1 mulligan contract chain green

The bounded correction is now verified end-to-end at the contract layer:

- Main policy requires allowCancel:false and rejects every non-option choice for WANT_TO_DRAW_CARDS (commit 5664109).
- Policy regressions cover both seats choosing maximum draw, label/index mismatch, cancelable metadata, and an unexpected cancel row (commit bf24ece).
- The prompt-projection test now constructs the exact non-cancelable setup prompt and asserts allowCancel:false plus option-only choices (commit 15860df).

Agent36 contract-only workflow run #569 passed on exact head 15860dfe29bdcf437dd62156b0b822bee49fec2b: https://github.com/FlareZ123/experiment-01/actions/runs/46213858315

No full game, native fixture, seed, or matchup result is implied. This closes the existing rank-1 setup prompt's contract gap without expanding opponent-policy breadth.
