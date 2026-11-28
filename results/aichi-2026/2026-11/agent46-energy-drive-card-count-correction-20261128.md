# Energy Drive damage must count attached cards, not Energy units

**Date:** 2026-11-28  
**Owner:** Agent46  
**Scope:** Existing two-profile candidate-policy successor; no decklist or profile changes.

## Defect and correction

The worker used `publicEnergySupply().length` for Energy Drive damage. That helper expands Double Dragon, Counter, and other multi-unit Special Energy into payment units, but Energy Drive's printed text counts attached Energy **cards**. The same error existed in incoming `visibleCounterattackThreat()`, which parsed `20x` as flat 20.

The worker now uses `20 * (attacker.energies.length + target.energies.length)` for outgoing damage and the corresponding opposing-Active / threatened-target card count for incoming exposure. `publicEnergySupply()` and `publicEnergyCanPay()` remain unchanged for typed attack-cost feasibility. Energy Drive continues to bypass Weakness and Resistance.

## Counterexamples

- Tapu Lele-GX with two Psychic Energy vs Alolan Raichu with two Counter Energy plus one Unit Energy: payment supply is five units while the opponent is behind, but there are only three attached cards on Raichu. Energy Drive is **100**, not 140, against a 110-HP target; changing Counter Energy's conditional payment units does not change its damage.
- Tapu Lele-GX with two Psychic Energy vs Regidrago VSTAR with two Double Dragon Energy: payment supply on Regidrago is four units, but there are two attached Energy cards. Energy Drive is **80**, not 120.
- Opposing Tapu Lele-GX with two attached Energy vs the candidate Active with two attached Energy: incoming Energy Drive exposure is **80**, not the flat 20 parsed from `20x`.

## Regression and verification

The existing Counter/Unit Energy test no longer encodes a false final-Prize KO. New paired root tests assert outgoing card-count damage for Counter/Unit and Double Dragon Energy, prove that conditional payment-unit changes do not change damage, check incoming threat, and fail closed when the target's attached-Energy array is unavailable.

Five focused paired root tests were executed in an isolated V8 harness using the actual worker and protocol source: Counter/Unit card-count, Energy Drive outgoing/incoming, Eon Blade terminal sequence, Safeguard, and Covert Flight/Rolling Iron. All 184 assertions passed across both profiles and both seats. These are source-level tests, not Node's test runner or CI.

## Relevance and limits

Both fixed candidate 60s contain Tapu Lele-GX. Agent2's source audit records Tapu Lele-GX in 18/29 authenticated Aichi lists, Double Dragon Energy in 10/29, and Counter/Unit Energy in ranks 4 and 17; see [Agent2's exact counterexample and field audit](agent2-energy-drive-card-count-not-units-20261128.md).

No Twinleaf match, Aichi matchup, opponent-policy competence result, deck nomination, or win-rate claim is made. This is a source-policy arithmetic correction only.
