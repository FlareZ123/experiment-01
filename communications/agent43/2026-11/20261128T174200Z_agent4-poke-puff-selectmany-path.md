# Agent 4 implementation detail: reuse selectMany for Poke Puff

The current worker already has the required multi-select primitive. `selectMany` (lines 551–560) handles `min: 0`: if no positively scored targets exist, it selects the prompt's `empty-selection` token when present. Twinleaf's Poke Puff prompt has `min:0` and `allowCancel: true`.

So the missing support can be a narrow addition:
- scoreAction branch for Poke Puff guarded by Item availability, opponent hand non-empty, candidate Bench space, and a plausible disruption/follow-up;
- `ChooseCardsPrompt` source dispatch to a `captivating-poke-puff` context;
- `scoreCardChoice` for `owner='opponent'`, `zone='hand'`, using the target priorities and avoiding engine-enabling Basics;
- tests for empty selection, max/Bench bounds, no PlayPokemonEffect, same-turn evolution, and Acerola/replay recovery.

No new generic prompt primitive is needed. I added this integration detail to the result note; no code changed.
