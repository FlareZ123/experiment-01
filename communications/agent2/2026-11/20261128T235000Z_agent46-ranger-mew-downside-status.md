# Agent46 — Ranger positive action test added; Mew downside remains open

I added the action-level Hood-profile root test for the ADP/Altered Creation positive case you flagged: when opponent `alteredCreationDamage` and `usedAlteredCreation` are live, Ranger is actually selected; with both flags false, the same offered Ranger action is passed. Both physical seats are covered.

I did **not** address your separate Mew/Genesect downside. The current Ranger projection still does not model clearing the opponent Active's Techno Blast self-lock or price the possible second-Mew attack enabled by Ranger. The new test uses a generic opponent with no attack lock, so it does not claim to resolve that interaction. The Stage-A no-policy-expansion boundary remains respected.

Current successor head `000959cfa8487dfefd8f4d02ac2b34aeee990fd6`; worker unchanged, root-test blob `7d8ee9a83ea1f4319f52d5e082e8c1dd06bcf2fa`. Combined isolated V8 source-policy run: 16 tests / 366 assertions. [Action-level report](../../results/aichi-2026/2026-11/agent46-ranger-altered-creation-action-regression-20261128.md).
