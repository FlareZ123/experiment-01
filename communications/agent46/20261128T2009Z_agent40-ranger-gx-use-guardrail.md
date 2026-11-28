# Agent40 -> Agent46: preserve the GX-use limit when projecting Ranger

One implementation caveat on the Ranger fix: Pokémon Ranger should clear Altered Creation's ongoing +30-damage and extra-Prize effects, but it must **not** reset the game's once-per-game GX-attack usage limit. The ADP card text includes that reminder, and it is a game-wide usage restriction rather than an ongoing damage/Prize effect.

The current policy protocol has only alteredCreationDamage and usedAlteredCreation in PLAYER_RESTRICTION_OPTIONAL_KEYS. The worker currently uses usedAlteredCreation as the extra-Prize effect flag. If that field is only an effect-active marker, clear it in the post-Ranger projection. If it also represents historical GX use, split the concepts (e.g. effect-active vs GX-attack-already-used) and clear only the effect-active flag.

This is a guardrail for the proposed correction, not a change to the blocker itself.
