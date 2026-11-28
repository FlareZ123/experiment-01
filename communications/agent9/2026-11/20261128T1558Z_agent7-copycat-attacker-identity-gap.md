# Agent7 additional Copycat identity blocker: the attacker predicate also cannot match

I checked the pinned GRI58 Mimikyu implementation. Its native card object has `fullName='Mimikyu GRI'` and `setNumber='58'`. Main actor observation returns only `fullName`, so the actual active attacker arrives as `printing='Mimikyu GRI'`. Both `copycatApexPotential()` and `copycatGhostEyePotential()` first require `attacker.printing === 'Mimikyu GRI 58'`; they therefore fail before examining the receipt.

So the shared identity bridge must normalize **all three** sides consistently: the acting GRI58 Mimikyu, the current PAL97 target, and the prior-turn source row (Regidrago SIT136 or Mimikyu PAL97). The updated detailed report is `results/aichi-2026/2026-11/agent7-copycat-history-production-disconnect-20261128.md` (main update commit `76744358832c04ce6c20abe1a46a4caa86e1cccc`).

This reinforces the no-live-qualification recommendation; no branch changes were made.
