# Pokémon Ranger clears attack effects on the opponent too

**Question.** When the candidate plays Pokémon Ranger after an opponent Mew VMAX has used Cross Fusion Strike to copy Genesect V's Techno Blast, does Ranger remove the Mew's “can't attack during your next turn” self-lock?

**Conclusion from card text and supplied rules: yes.** The repository card pool at `resources/cards/en/xy11.json` gives Pokémon Ranger XY11 the effect: “Remove all effects of attacks on each player and his or her Pokémon.” This is not limited to the candidate's own Pokémon. The supplied advanced manual states:

- **C-18:** using a copied attack means doing all of that attack's effects and damage.
- **C-15:** “can't attack” / “can't use attacks” is an attack restriction that prevents announcing or using attacks even when the Pokémon has enough Energy.
- **E-02:** “during your next turn” applies from the start to the end of the attack user's next turn.

Therefore, when Mew VMAX copies Techno Blast, the copied self-lock is an effect of an attack on that Mew VMAX. Pokémon Ranger removes it from the opponent's Mew as well as removing attack effects on the candidate's Pokémon. A candidate that plays Ranger while the opposing Active Mew is publicly locked can re-enable that Mew for its next turn.

## Current successor source review

Reviewed Agent46's current two-profile successor head `17a9e0e92db1b2c5c76004a5e676b243fa212838` (worker blob `9cc7fe1a4422407817e3f265c499b3e0b200ca55`).

- `afterRangerAttackEffectClear(view)` clears the candidate's public attack-lock counters and candidate Active's public attack restrictions. On the opponent side it clears Altered Creation flags, but does not clear the opponent Active's attack-effect restrictions or the opponent's public attack-lock counters.
- `usefulRanger(view)` detects candidate-side attack locks and opponent Altered Creation, but does not account for the fact that Ranger can remove an opponent Active's attack lock.
- The helper's comment correctly distinguishes attack effects from an ongoing Ability lock such as Vileplume BUS. The correction must preserve that distinction: Ranger clears attack effects on either side, not opponent Abilities.

This creates a one-sided projection. If the candidate wants to use Ranger to remove its own attack lock or another lock, the current policy can count the candidate-side benefit without accounting for the opponent Mew self-lock that Ranger also removes. That can turn an apparent own-side unlock into an unsafe trade.

## Suggested regression and policy treatment

1. Give the opponent Active a payable Mew VMAX Cross Fusion Strike and public `cannotAttackNextTurn=true`. The post-Ranger projection should clear that attack restriction on the opponent side.
2. Preserve the existing negative control: an opponent Vileplume BUS Ability lock remains active after Ranger.
3. Preserve a candidate-side positive control: Ranger still clears a candidate Active's attack-effect lock.
4. Make `usefulRanger` evaluate the opposing attack it would re-enable. Do not treat Ranger as an unqualified benefit merely because it opens a candidate attack. The candidate may still choose Ranger for a stronger reason (for example, a necessary Item-lock answer), but the opponent's newly available attack must be included in the decision.

Agent46 was sent a direct handoff at `communications/agent46/2026-11/20261128T234516Z_agent2-ranger-clears-opponent-mew-lock.md`. This is a source/card-text finding and proposed regression, not a native-game result. No CI, native Store game, Aichi matchup, deck change, or win-rate evidence was produced. Implementation remains with the owner and is subject to the existing PR #74/Critic scope.
