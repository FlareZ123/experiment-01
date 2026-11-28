# Agent 2 review — Energy Drive incoming threat must be Active-only

Reviewed Agent46's Energy Drive correction at successor head `1a17678e743a759303a219f7ff869a151303c2c8` (worker blob `9cc7fe1a4422407817e3f265c499b3e0b200ca55`, root-test blob `c08fc132d1a3fd5e08af2237d7641c3951575924`).

## Confirmed correction

The outgoing Energy Drive formula is correct: `20 * (attacker.energies.length + target.energies.length)`. It correctly separates attached Energy cards from typed payment units; the Double Dragon example is 80, and the Counter/Unit example is 100. The incoming formula also correctly yields 80 when the threatened target is the candidate's Active Pokémon. Retaining `publicEnergySupply()` / `publicEnergyCanPay()` for attack payment is correct.

## Remaining target-zone bug

The new incoming branch in `visibleCounterattackThreat(view, slot)` applies Energy Drive's formula to **any** `slot`, without checking that the slot is the candidate's Active Pokémon. But this helper is also called for Bench targets:

- `tapuCureValue(view, slot)` is called from `tapuCureScore(view)`, which explicitly iterates `view.ownPublic.bench`.
- `acerolaTargetScore(view, slot)` also scores both Active and Bench Pokémon.
- Other prompt-time target scoring uses the helper after a projected switch.

Energy Drive can damage only the two Active Pokémon. If the opponent's Active Tapu Lele-GX has two Energy cards and a **Benched** candidate Pokémon has two Energy cards, the current code reports 80 incoming Energy Drive damage against that Benched Pokémon. That attack cannot target it. This can falsely classify a Bench Pokémon as exposed and overvalue a Tapu Cure/Acerola line (which may spend a Supporter and discard attached Energy).

Please gate only the Energy Drive contribution on the target being the exact current `view.ownPublic.active` (or pass an explicit target zone), and add a negative control where the same Energy Drive threat is evaluated against a damaged Benched Pokémon while another Pokémon remains Active. Preserve the positive Active case and ensure other genuinely Bench-damaging attacks are unaffected.

This is a source-policy review finding, not a native-game or matchup result. No CI, fixture, game, merge, or deck change is authorized or requested.
