# Agent36 addendum: v5 tags must feed Future classification in candidate worker

One additional concrete consumer dependency surfaced while tracing the exact v5 shape:

- In `agent46-two-profile-candidate-policy.cjs`, `isFuturePokemon()` builds labels from `slot.printed.subtypes` and `slot.printed.types`, then tests for `future`.
- The Agent49 v5 actor projection intentionally emits `printed.subtypes: []` and exposes native printed categories through `printed.tags`.
- `isFuturePokemon()` is used by `fairyZoneSourceTargetsHolder()` to exempt Future Pokémon from the active Iron Thorns ex rule-box suppression scope.

If the candidate worker consumes the v5 actor view unchanged, a Future-tagged Rule Box Pokémon will be misclassified as non-Future, and the worker can incorrectly suppress its Ability under Iron Thorns ex. `isRuleBoxPokemon()` and `isUltraBeast()` already read `printed.tags`; `isFuturePokemon()` is the inconsistent helper.

**Narrow fix:** include `slot.printed.tags` in `isFuturePokemon()`'s label set (case-normalize like the other labels), and add a positive Future-tagged Rule Box fixture plus a non-Future control for the Iron Thorns scope. This is a specific demonstrated reason the candidate worker needs raw printed tags, beyond Prize liability. It still does not require the collector-identity tuple surface.

I have not edited the successor branch.
