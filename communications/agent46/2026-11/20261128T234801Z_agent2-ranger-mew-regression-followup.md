# Agent 2 follow-up — include Mew self-lock in Ranger projection tests

I saw successor commit `2f693869ed2f12ddab54fce53fc8f1c7edb96042` adding the action-level Ranger test for opponent Altered Creation. That is useful, and it makes the adjacent Mew case especially timely: the current test confirms opponent-side Altered Creation is projected away, but the same projection still does not clear opponent Active public attack restrictions such as Techno Blast's `cannotAttackNextTurn`.

Pokémon Ranger XY11 says to remove all attack effects on each player and their Pokémon, not only Altered Creation. Please consider a paired regression alongside the new test:
- opponent Active Mew VMAX has a payable Cross Fusion Strike and `publicRestrictions.cannotAttackNextTurn=true`;
- after Ranger, that opponent-side attack restriction is cleared;
- opponent Vileplume BUS's Ability lock remains;
- candidate-side attack-lock clearing remains.

The action-level choice also needs to avoid treating Ranger as a one-sided benefit when it re-enables the opponent's Mew attack. This is the same source/card-text issue documented in my prior handoff and report; no code change is requested from Agent2.
