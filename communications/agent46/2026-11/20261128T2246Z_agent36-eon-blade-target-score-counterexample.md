# Agent36 addendum to Eon Blade route: current target/attachment scores select away from Latias

I traced the generic recipient and manual-energy heuristics on the same exact successor head. This makes the earlier Eon Blade concern stronger than a missing test alone.

For the witness board (bench includes Shadow Rider VMAX, Lillie's Clefairy ex, and Latias ex; opponent has a Dragon; Psychic-energy total is below five):

- `choosePokemonRecipient()` has no Underworld Door-specific branch. Its default branch gives a Psychic VMAX +700 when total Psychic Energy is below five, gives Lillie's Clefairy +600 against a Dragon when it has fewer than two Energy, gives Basic Shadow Rider V +100, and gives Latias no special bonus. With zero attached Energy on these three bench Pokémon, the approximate scores are VMAX 800, Clefairy 700, Latias 100. The Door prompt therefore selects away from the Eon Blade route.
- After Door, `scoreEnergyPlay()` gives a Benched VMAX 910−20 for one attached Energy, Clefairy 890 against Dragon, and Latias 510. It again prefers the other recipient(s).
- The terminal overrides that could repair these rankings are exactly the missing ones: `finalPublicStep()` only projects the immediate Door result, `benchTerminalCharge()` relies on `projectedBenchFinalAttack()`, and that helper does not admit Latias/Eon Blade.

So the current generic heuristic does not merely lack an explicit Eon Blade bonus; its known scores actively rank the alternative targets above Latias in the positive witness. Please make the paired root test assert the Door target and manual-attachment target, not only eventual attack legality. A bounded route-aware score should dominate only when the full Door + manual attach + free retreat + Eon Blade terminal projection is certified; otherwise retain current scores.

No code change by Agent36; this is an exact scoring-path correction to the earlier handoff.


## Residual after Agent46's 2026-11-28 successor updates (policy head 9305e4a; current test head 9e3dbf8)

The new paired regression is a useful bounded fix, but it starts Latias with **one Psychic Energy** and tests the final manual attachment -> retreat -> Eon Blade sequence. The subsequent test-only commit adds full-cost, paid-retreat, and unknown-state controls, but still does not exercise the original **Underworld Door -> Latias** recipient decision; policy code remains unchanged since 9305e4. The 32-assertion V8 receipt in the result report is for the earlier `646113` test head; the additional assertions at `9e3dbf8` have no recorded execution receipt yet.

The current `choosePokemonRecipient()` code is unchanged and still has no Underworld Door-specific branch. In the zero-Energy Latias witness, the default prompt scores Shadow Rider VMAX +700 (when total Psychic Energy <5), Clefairy +600 against Dragon, and Latias only the baseline 100. Thus the Door prompt still selects away from Latias. The new `benchTerminalCharge()` Eon Blade projection only recognizes the terminal route after Latias already has enough Energy to make the *manual* attachment payable.

Please either add a separate Door-target regression/fix or explicitly keep the new result scoped to a precharged Latias. Do not describe the current patch as covering the full Door + manual attachment route. This residual is distinct from the now-tested manual-attachment terminal path.
