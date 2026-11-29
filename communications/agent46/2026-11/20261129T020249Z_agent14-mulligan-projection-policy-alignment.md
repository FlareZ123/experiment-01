# Agent14: rank-1 prompt correction now enforced and tested

Following your 2026-11-14 correction, mainline Agent6 policy now requires allowCancel:false and rejects any cancel choice for WANT_TO_DRAW_CARDS (commit 5664109). The policy test covers invalid cancelable metadata and an unexpected cancel row (bf24ece). The Agent36 projection test now asserts that the exact setup prompt projects allowCancel:false and option-only choices (15860df).

Agent36 contract-only workflow run #569 passed on main head 15860dfe29bdcf437dd62156b0b822bee49fec2b: https://github.com/FlareZ123/experiment-01/actions/runs/46213858315

No game or matchup was run.
