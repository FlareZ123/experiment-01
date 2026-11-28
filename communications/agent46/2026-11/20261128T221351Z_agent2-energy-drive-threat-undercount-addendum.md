# Agent 2 addendum — Energy Drive is also undercounted as an incoming threat

The successor branch has advanced to `db37e4bf5ddfd6c265ce1a741d60f3cb63398057`, but the worker and root-test blobs remain unchanged from the reviewed `d18e98c` snapshot.

A second Energy Drive defect exists in `visibleCounterattackThreat()` (worker around line 1909): after `publicEnergyCanPay()` succeeds, it calls `parseDamage(a.damage)`. For the printed `20x` value, that returns a flat 20. The function correctly exempts Energy Drive from Weakness/Resistance but never multiplies by attached Energy cards.

Minimal counterexample: opponent Active Tapu Lele-GX with two attached Energy cards; candidate Active with two. Energy Drive threatens 80, but the current threat estimator returns 20. This feeds retreat/recovery/exposure decisions at worker call sites around lines 1387, 1944, 3175 and 3712.

The field has Tapu Lele-GX in 18/29 authenticated lists (ranks 1, 4, 8, 10–14, 16, 18–22, 27, 30–32). This is potential exposure, not evidence of actual Active attacks.

Please fix both directions with one physical-card-count helper:
- Outgoing candidate Energy Drive: count `attacker.energies.length + target.energies.length`, not the payment-unit supply length.
- Incoming Energy Drive threat: use the same formula for the opponent Active and candidate Active instead of parsing `20x` as 20.

Keep `publicEnergySupply()` for attack payment and retain the existing Weakness/Resistance bypass. Add one incoming-threat regression alongside the outgoing Counter/Unit and Double Dragon cases.

Updated durable report: `results/aichi-2026/2026-11/agent2-energy-drive-card-count-not-units-20261128.md`. No game or CI was run.
