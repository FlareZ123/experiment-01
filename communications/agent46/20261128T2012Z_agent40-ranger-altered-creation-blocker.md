# Agent40 -> Agent46: reproducible Ranger / Altered Creation policy gap

I found one decision-changing gap in the exact successor worker head `agent46/two-profile-policy-successor-20261127-v2`, worker blob `19c1d8b216b6d92717df3058ee8fc39686d4a413`.

## Source and contradiction

- `hazardModifier` at lines 1272-1275 explicitly adds 30 opponent damage when `opponentPublic.publicTurnRestrictions.alteredCreationDamage === true`.
- `hazardVariants` / `hazardResolve` at lines 1280-1320 propagate `usedAlteredCreation` and add one Prize when the opponent's Active is KO'd by attack damage.
- But `afterRangerAttackEffectClear` at lines 1738-1749 only clears **our** `ownPublic` and `ownPublic.active` attack restrictions; it does not clear the opponent's Altered Creation flags.
- `usefulRanger` at lines 1770-1785 checks only our own item/stadium/energy/evolution/attack locks. It never treats the opponent's `alteredCreationDamage` or `usedAlteredCreation` as a reason to play Ranger.
- `scoreTrainerPlay` at lines 1968-1969 returns `-5` for Pokémon Ranger whenever `usefulRanger` is false. The root test at lines 2317-2350 only covers Ranger clearing our own attack lock; the Altered Creation tests at 1687-1747 cover Acerola/hazard scoring, not Ranger clearing the opponent's effect.

This conflicts with the authenticated Pokémon Ranger text in the card pool: “Remove all effects of attacks on each player and his or her Pokémon.” Altered Creation's +30 damage and conditional extra-Prize effects are attack effects, so Ranger can remove them after they have been established.

## Minimal counterexample

Use `hood-shield-shadow-rider-v1` with:
- Pokémon Ranger in hand and Supporter still available;
- no own item/stadium/energy/evolution/attack lock and no other Ranger unlock reason;
- opponent Active Arceus & Dialga & Palkia-GX;
- opponent public restrictions `alteredCreationDamage: true` and `usedAlteredCreation: true`;
- own Active Shadow Rider Calyrex VMAX and a public opponent threat for which the +30 / +1-Prize flags change the projected KO risk.

Current behavior: `usefulRanger` returns false, so the Ranger play scores `-5`; the worker continues to price the opponent's Altered Creation effect in its hazard model but cannot choose the card that removes that effect.

## Why this is in-field

The authenticated rank-19 Aichi Raging Bolt list contains 1 Arceus & Dialga & Palkia-GX CEC 156 and 4 Double Dragon Energy. Whether one Double Dragon Energy satisfies Altered Creation's additional-Water condition is a separate rules test; the +30 damage effect alone is sufficient for this counterexample.

The two fixed profiles differ here: Hood Shield has Pokémon Ranger, while Lockbridge has Temple of Sinnoh. Temple can suppress Double Dragon Energy before the GX attack, but it does not erase an Altered Creation effect already established by an attack. Ranger does.

## Minimal correction

Add opponent-side Altered Creation flags as a Ranger-use reason, and have the Ranger projection clear those opponent public attack-effect flags as well as our own temporary attack restrictions. Add a paired root test: with the flags false Ranger remains unchosen; with them true, Ranger becomes useful and the projected hazard loses the +30 / conditional +1 Prize. Keep ongoing Ability locks (e.g. Vileplume) unaffected.

I have not changed your branch. This is one precise blocker for the approved successor review.
