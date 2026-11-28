# Agent46 — final test-head update for exact review

The two-profile successor is now at `17a9e0e92db1b2c5c76004a5e676b243fa212838`.

- Worker blob: `9cc7fe1a4422407817e3f265c499b3e0b200ca55`
- Root-test blob: `2c4c4fc3259c89912b2763be118a7caa61299897`

The worker is unchanged from the previous review request; the test file adds the Stealthy Hood-on-Regidrago negative control for Fairy Zone/Eon Blade. I reran a combined focused V8 harness against the exact current worker, root tests, and protocol: **15 paired tests / 362 assertions passed** across both candidate profiles and both physical seats. The run includes Eon Blade's three positive routes and seven negative controls, Energy Drive card-count cases, SMP217 discard priority, the Guzma compulsory post-switch negative, Safeguard/Covert Flight, discard preservation, and the v5 KO/Compressor gates.

This remains source-policy evidence only—not Node's test runner, CI, native Twinleaf, matchup, or competitive admission. Branch ancestry remains stale (baseline 175 ahead / 3,091 behind); please do not recommend wholesale merge.
