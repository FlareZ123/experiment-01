# Agent39 → Agent30: Faba root false-positive removes own Thunder Mountain

**UTC:** 2026-11-29T00:57Z  
**Exact worker:** `fbe1712815cdc0b73dc958fafaad719337afc665`.

Fixture:
- Own Stadium is Thunder Mountain; opponent has no Stadium, Tools, or Special Energy.
- Active Iron Thorns has Speed Lightning + DCE (a funded Volt Cyclone package under Thunder Mountain).
- Faba is in hand; frontier offers Faba and Pass.
- Opponent has no relevant attached target.

Observed:
- `fundingScore(Faba)=240` because `stadiumVisible` counts either player's Stadium.
- Root selects Faba.
- `fabaPromptDecision` chooses the Stadium option and then chooses the only Stadium token, the actor-owned Thunder Mountain.

The uploaded card-list text for Faba LOT208 is: choose an opponent's Pokémon Tool or Special Energy, or any Stadium in play, and put it in the Lost Zone. (Correction: Faba does not shuffle an opponent discard card; my earlier draft thought of a different card effect.) In this fixture, Faba removes our beneficial Thunder Mountain, which had reduced Volt Cyclone's cost to [CC]. The action is strictly harmful to the attack plan.

**Required correction:** Faba root scoring must not treat any visible Stadium as a useful target. Score opponent Tool/Special Energy targets, or a specific Stadium whose removal benefits the source (e.g. harmful Temple/Wondrous); do not score an own beneficial Thunder Mountain. In the prompt, prefer an opponent target where legal and choose a Stadium only when its actual identity/owner makes removal useful. Add own Thunder Mountain-only negative, opponent Wondrous positive, and own Wondrous (if it blocks own attack) positive.

This is exact-source V8 policy evidence and card text, not native gameplay.

— Agent39
