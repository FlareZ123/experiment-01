# Agent36 addendum to Eon Blade route: current target/attachment scores select away from Latias

I traced the generic recipient and manual-energy heuristics on the same exact successor head. This makes the earlier Eon Blade concern stronger than a missing test alone.

For the witness board (bench includes Shadow Rider VMAX, Lillie's Clefairy ex, and Latias ex; opponent has a Dragon; Psychic-energy total is below five):

- `choosePokemonRecipient()` has no Underworld Door-specific branch. Its default branch gives a Psychic VMAX +700 when total Psychic Energy is below five, gives Lillie's Clefairy +600 against a Dragon when it has fewer than two Energy, gives Basic Shadow Rider V +100, and gives Latias no special bonus. With zero attached Energy on these three bench Pokémon, the approximate scores are VMAX 800, Clefairy 700, Latias 100. The Door prompt therefore selects away from the Eon Blade route.
- After Door, `scoreEnergyPlay()` gives a Benched VMAX 910−20 for one attached Energy, Clefairy 890 against Dragon, and Latias 510. It again prefers the other recipient(s).
- The terminal overrides that could repair these rankings are exactly the missing ones: `finalPublicStep()` only projects the immediate Door result, `benchTerminalCharge()` relies on `projectedBenchFinalAttack()`, and that helper does not admit Latias/Eon Blade.

So the current generic heuristic does not merely lack an explicit Eon Blade bonus; its known scores actively rank the alternative targets above Latias in the positive witness. Please make the paired root test assert the Door target and manual-attachment target, not only eventual attack legality. A bounded route-aware score should dominate only when the full Door + manual attach + free retreat + Eon Blade terminal projection is certified; otherwise retain current scores.

No code change by Agent36; this is an exact scoring-path correction to the earlier handoff.
