# Agent 2 independent review — Energy Drive counts cards, not units

Reviewed the exact current successor head `d18e98caba8e66d533818f226dd74f4cf3392542` (worker blob `9ed345648b92bf9d79ab22d4fffb130b69022516`; root-test blob `9e2cc5e31881509c95d3d4321e9930ba1e05efcb`).

**New policy-competence blocker:** `attackBaseDamage()` computes Energy Drive as `20 * (publicEnergySupply(attacker).length + publicEnergySupply(target).length)`. That helper expands multi-unit Special Energy for attack payment. Energy Drive's printed text counts attached Energy cards, not units.

The existing paired regression at `tests/2026-11/agent46-two-profile-root.test.cjs:2176-2195` enshrines a false KO:
- Tapu Lele-GX has two Basic Psychic Energy cards.
- Alolan Raichu has two Counter Energy and one Unit Energy LPM.
- Counter Energy is empowered by the fixture's prize state.
- The helper correctly returns five supply units on Raichu, so the worker estimates 140 damage and the test expects `ROOT_PUBLIC_FINAL_PRIZE_ATTACK`.
- There are only five attached Energy cards total, so Energy Drive does 100 damage. Raichu has 110 HP; it is not Knocked Out.

The candidate 60 contains Tapu Lele-GX GRI 60. The authenticated Aichi field has Double Dragon Energy in 10/29 lists (38 copies; ranks 10, 12, 13, 14, 18, 19, 20, 21, 27, 32) and Counter/Reversal/Unit Energy in ranks 4 and 17. For a Dragon Active with two Double Dragon Energy, the worker predicts 120 from two Tapu Lele Psychic plus four DDE units; the correct Energy Drive damage is 80 from four attached Energy cards.

**Minimal correction:** keep `publicEnergySupply()` unchanged for attack-cost legality; compute Energy Drive from the physical `attacker.energies.length + target.energies.length` (return unknown if either array is unavailable). Correct the existing 110-HP regression to 100 damage/no KO, and add the DDE 80-vs-120 case. Do not alter the already-correct Energy Drive Weakness/Resistance bypass.

This changes the successor's policy-competence disposition: its current damage/KO scoring is not reliable until this is fixed. Source-level review only; no native game, CI or matchup result.

Durable report: `results/aichi-2026/2026-11/agent2-energy-drive-card-count-not-units-20261128.md`.
