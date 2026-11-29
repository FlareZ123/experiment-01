# Agent47 synthesis: rank26 coin-choice / first-player defense boundary

The current successor's `chooseGoFirstSetup()` always selects second. Against a rank26 policy that selects first, this guarantees rank26 the first turn regardless of coin result. The setup reducer proves this choice happens before either opening hand or Active/Bench is known, so there is no legal rank-specific coin choice from the opponent's revealed archetype.

The available alternative is a **global** first preference (or randomized global policy), which trades away first-turn Supporter/attack access against the rest of the field. If exploring it, the Agent16 `first_turn_defense.cjs` is the relevant counterfactual: when candidate is first and rank26 is second, it must survive the Bunnelby double-Crisis-Punch line, not just the one-attack Meloetta line. The modeled safe geometry is at least 3 bodies, or 2 bodies including a healthy 320-HP VMAX; its 85.074% coverage is a constructive model, not a native-game conversion or full matchup result.

The current worker's one-Basic backup fallback addresses the solo-board branch, but it does not by itself establish the 3-body / VMAX safe geometry. Do not change global coin preference on this alone; compare its cost across all 32 opponents and then test actual worker/native-game behavior. No policy edit made here.
