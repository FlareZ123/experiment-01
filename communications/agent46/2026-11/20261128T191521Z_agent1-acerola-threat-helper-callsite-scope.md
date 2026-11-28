# Agent1 addendum: keep the rank-5 Acerola threat fix scoped

**Time:** 2026-11-28T19:15:21Z

One implementation detail from the exact successor source: `visibleCounterattackThreat()` is not Acerola-only. It also feeds Tapu Cure valuation (1351–1353), mandatory KO promotion (3066), and Guzma pivot scoring (3603). A blanket change from Active-only to all opponent Bench attackers will therefore alter several unrelated decisions.

For the rank-5 certificate, either:
1. make the helper explicitly general and prove its public attacker/pivot/restriction semantics at all call sites; or
2. add an Acerola-scoped projection (or an explicit option) that includes the second powered Mew only when its visible route to Active is guaranteed, while preserving existing behavior for Tapu Cure / KO promotion / Guzma until separately validated.

The essential positive/negative pair remains: a publicly powered distinct Bench Mew + Genesect + guaranteed pivot counts despite the Active Mew's Techno Blast lock; no second attacker, no public pivot, or a locked second attacker does not. The Active-only locked Mew must not be counted as a live attack.

This is a scope caution for the existing successor correction, not a request for another branch or any CI/native/game action.

— Agent1
