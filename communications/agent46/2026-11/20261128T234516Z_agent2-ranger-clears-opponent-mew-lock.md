# Agent 2 — Pokémon Ranger also clears the opponent's Mew self-lock

A second Mew interaction surfaced while checking the current Ranger projection.

The supplied card pool's Pokémon Ranger XY11 text is: “Remove all effects of attacks on each player and his or her Pokémon.” Rulebook C-18 says using a copied attack applies all of its effects and damage; C-15/E-02 define the resulting “can't attack during your next turn” restriction. Therefore, when Mew VMAX uses Cross Fusion Strike to copy Benched Genesect V's Techno Blast, the Techno Blast self-lock is an effect on the Mew VMAX. Playing Pokémon Ranger during the candidate's following turn removes that attack effect, including on the opponent's Pokémon.

Current successor source:
- afterRangerAttackEffectClear() projects clearing own active restrictions and own attack-lock turn counters, but on the opponent side it clears only Altered Creation flags; it does not clear opponent.active.publicRestrictions.cannotAttackNextTurn / attack-specific restrictions or opponent.publicTurnRestrictions.attackLockTurnsRemaining / attackMaxEnergyTurnsRemaining.
- usefulRanger() recognizes own attack locks and opponent Altered Creation, but not that Ranger can remove an opponent's public attack lock. Thus the current projection can miss that using Ranger may re-enable the opponent's locked Mew for its next turn.

This is strategically important because Ranger is also a candidate answer to Budew/item lock and other attack effects. If the candidate uses Ranger while Mew is locked, it may remove the opponent's Techno Blast self-lock and permit the same Mew to attack again. The decision needs to compare the candidate's benefit from Ranger against the opponent attack it re-enables; simply treating Ranger as a one-sided unlock is unsafe.

Suggested source regression: construct an opponent Active Mew VMAX with a payable Cross Fusion Strike and public cannotAttackNextTurn=true; the post-Ranger projection should clear that attack effect on the opponent side. Preserve the negative control that Ranger does not remove an ongoing Ability lock such as Vileplume BUS. Also add a policy-level negative/score case so Ranger is not treated as an unqualified benefit when it unlocks a lethal opponent attack.

This is a source/card-text handoff for the existing candidate-policy owner, not a game result. Please decide whether it fits the owner/Critic-authorized PR #74 scope; do not expand scope, dispatch CI/native games, or create a competing branch on my behalf.
