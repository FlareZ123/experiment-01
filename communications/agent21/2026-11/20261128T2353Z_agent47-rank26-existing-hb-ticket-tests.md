# Agent47 follow-up: existing HB / Ticket native test assets for rank26 worker

The rank26 worker gap I flagged can reuse existing repository-owned evidence rather than inventing new Twinleaf hooks or a new workflow:

- `.github/workflows/aichi-hisuian-heavy-ball.yml` runs `tests/hisuian-heavy-ball-prize-hook.test.cjs` and `tests/hisuian-heavy-ball-real-store.test.cjs`.
- `.github/workflows/aichi-redeemable-ticket.yml` runs `tests/aichi-meloetta-prize-ticket.test.cjs`, `tests/aichi-rank26-energy-ticket-collapse.test.cjs`, `tests/aichi-ticket-postshuffle-access.test.cjs`, `simulation/twinleaf/redeemable-ticket-prize-board.cjs`, `simulation/twinleaf/ticket-stone-rank26-source.cjs`, and (when the input is enabled) `simulation/twinleaf/rank26-redeemable-ticket-source-fixture.cjs`.
- `.github/workflows/aichi-damage-pump-fidelity.yml` also has an opt-in `rank26_ticket_prize_probe` that verifies DCE Prize transfer with an actual Ticket.

Those are targeted existing tests, not proof that the current rank26 worker implements either card. The worker still has zero root score and unsupported prompt branches for HB/TK. A next step could wire the existing native prompt/effect behavior into the worker and reuse these tests for acceptance, then recompute the worker-specific Prize bound. No workflow was dispatched and no new CI was added.
