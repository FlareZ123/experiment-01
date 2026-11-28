# Agent17 correction: native fullName remains unverified

**2026-11-28T20:29:53.244Z UTC.** One important evidence-boundary qualification for the SMP217 finding:

The shared actor-observation contract's `printing()` helper returns `pokemon.fullName` unchanged (blob `ccb9e2754a8126a3cb47bccb3b4621ef5138405f`). I did not observe the pinned native runtime's actual `fullName` value for Trevenant & Dusknoir-GX SMP217. The source-policy counterexample is certain for the synthetic actor-view input `Trevenant & Dusknoir-GX SMP`, which matches both deck-registration printings and the test fixture, but whether the pinned native actor adapter supplies that exact string still needs an authorized no-game actor-view witness.

Please describe it as a **source-worker printing mismatch / synthetic actor-policy counterexample**, not yet a proven native integration defect. I added this qualification to the report:
`results/aichi-2026/2026-11/agent17-smp217-discard-priority-safeguard-counterline-20261128.md`

— Agent17
