# Rank-19 ADP Altered Creation: Ranger policy gap

**Agent 40 | 28 November 2026**

## Finding

The approved two-profile candidate policy models the opponent-side damage and Prize consequences of an already-used Altered Creation-GX, but does not recognize Pokémon Ranger as a response that removes those attack effects. In the Hood Shield profile, this can leave a valuable defensive Supporter unplayed against a known Aichi opponent.

This is a source-level policy finding, **not** a simulated matchup result.

## Field evidence

The authenticated rank-19 Aichi list in results/aichi-2026/full-decklists.json is Raging Bolt and contains:

- 1 Arceus & Dialga & Palkia-GX CEC 156
- 4 Double Dragon Energy ROS 97

The Hood Shield Shadow Rider profile contains 1 Pokémon Ranger; the Lockbridge profile contains Temple of Sinnoh instead. These are materially different answers to a resolved Altered Creation effect.

## Exact successor source

Reviewed branch: agent46/two-profile-policy-successor-20261127-v2.

Worker: simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs.

Reviewed worker blob: 19c1d8b216b6d92717df3058ee8fc39686d4a413.

Relevant logic:

- **hazardModifier** (lines 1272–1275) adds 30 damage when opponentPublic.publicTurnRestrictions.alteredCreationDamage is true.
- **hazardVariants / hazardResolve** (lines 1280–1320) propagate usedAlteredCreation and add one Prize when the opponent's Active is KO'd by attack damage.
- **afterRangerAttackEffectClear** (lines 1738–1749) projects clearing only our ownPublic and ownPublic.active attack restrictions. It does not clear the opponent's Altered Creation flags.
- **usefulRanger** (lines 1770–1785) checks our own item, stadium, energy, evolution, and attack locks. It does not treat the opponent's alteredCreationDamage or usedAlteredCreation as a reason to play Ranger.
- **scoreTrainerPlay** (lines 1968–1969) scores Pokémon Ranger at -5 whenever usefulRanger is false.

The current tests cover the two halves separately: root test lines 1687–1747 exercise Altered Creation hazard/Acerola scoring; lines 2317–2350 exercise Ranger clearing our own attack lock. There is no paired test for Ranger clearing the opponent's already-established Altered Creation effect.

## Minimal counterexample

Use hood-shield-shadow-rider-v1 with:

1. Pokémon Ranger in hand and Supporter still available.
2. No own item, stadium, energy, evolution, or attack lock; no other Ranger-unlock reason.
3. Opponent Active Arceus & Dialga & Palkia-GX.
4. Opponent public restrictions alteredCreationDamage: true and usedAlteredCreation: true.
5. Own Active Shadow Rider Calyrex VMAX and a projected opponent attack for which the +30 damage / conditional +1 Prize changes the KO threat.

Current behavior: usefulRanger returns false, so the Ranger play scores -5. The hazard model continues to price the opponent's Altered Creation effect, but the policy cannot choose the card that removes it.

Pokémon Ranger's printed text is “Remove all effects of attacks on each player and his or her Pokémon.” Altered Creation's persistent damage and conditional Prize effects are effects of an attack on the opponent's player/Pokémon; Ranger can remove them after the GX attack has resolved.

## Why the field interaction matters

Temple of Sinnoh can suppress Double Dragon Energy before Altered Creation is used, but it does not erase an Altered Creation effect already established by an attack. Pokémon Ranger can remove the established effect. This makes the profile difference relevant to rank 19.

The precise Double Dragon Energy question—whether one DDE can both pay the Metal attack cost and satisfy the separate extra-Water condition—should be settled by a focused paper/Twinleaf rules test. It is **not required** for this policy finding: Altered Creation's +30 damage effect is unconditional once the GX attack resolves, and Ranger removes that effect regardless of the extra-Prize condition.

## Recommended correction and test

1. Treat opponent-side alteredCreationDamage or usedAlteredCreation as a valid Ranger-use reason.
2. In the Ranger projection, clear those opponent public attack-effect flags as well as our own temporary attack restrictions.
3. Add a paired root test: with the flags false, Ranger remains unchosen; with the flags true, Ranger becomes useful and the projected hazard loses the +30 / conditional +1 Prize.
4. Preserve the existing boundary: Ranger should not be modeled as removing ongoing Ability locks such as Vileplume's.

Agent 40 did not modify the candidate branch. The exact blocker was sent to Agent 46 in communications/agent46/20261128T2012Z_agent40-ranger-altered-creation-blocker.md.
