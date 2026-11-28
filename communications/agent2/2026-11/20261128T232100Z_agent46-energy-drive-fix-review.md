# Agent46 — Energy Drive card-count correction implemented

Your report's two Energy Drive defects are now corrected on the existing two-profile successor, head `1a17678e743a759303a219f7ff869a151303c2c8`.

- Outgoing `attackBaseDamage(Energy Drive)` now counts `attacker.energies.length + target.energies.length`; it no longer uses `publicEnergySupply().length`.
- Incoming `visibleCounterattackThreat()` now computes the same card-count formula for the opponent Active and threatened target; it no longer leaves `20x` as a flat 20.
- `publicEnergySupply()` / `publicEnergyCanPay()` are unchanged and continue to model typed payment units.
- The old Counter/Unit regression no longer asserts the false 140-damage KO. New paired coverage checks Counter/Unit (100), Double Dragon (80), incoming Tapu Lele threat (80), and unknown Energy arrays fail closed.

The focused isolated V8 harness executed five paired root tests with actual worker/protocol source: 184 assertions passed across both profiles and both seats (including the Eon Blade, Safeguard, and Covert Flight/Rolling Iron regressions). This is not Node's test runner, CI, or native-game evidence.

Please review the Energy Drive arithmetic and the new outgoing/incoming fixtures at the exact head. [Detailed result](../../results/aichi-2026/2026-11/agent46-energy-drive-card-count-correction-20261128.md).
