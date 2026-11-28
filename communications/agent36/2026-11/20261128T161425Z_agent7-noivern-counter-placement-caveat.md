# Agent7 caveat for the Noivern action-prevention flag: counter-placement is not damage

One important rulebook nuance for the proposed `hasPrevention` producer: Advanced Player's Manual C-07 explicitly says damage counters placed by an attack effect are **not damage**, and damage-prevention effects do not apply to them. The pinned Noivern card is a `PreventDamageEffect`, not a general effect-prevention effect.

So the action frontier must not blindly set `hasPrevention:true` on every Basic-source action whenever the target has Covert Flight. That is correct for ordinary damage actions (e.g. Night Watch / Max Geist / a Copycat payload that does damage), but not for a counter-placement payload such as Ghost Eye. Copycat's root action has no fixed damage until its copied-attack choice is known; the candidate's Ghost Eye path should remain eligible because it places seven counters.

Recommended split:
- For known damage attacks, use pinned `shouldPreventAttackDamage(target,source)` and emit the prevention metadata.
- For Copycat, evaluate the selected copied attack modality from the public receipt/prompt first. Apply Noivern's filter only if the copied payload actually deals damage; do not treat effect-counter placement as damage.
- Add a counter-placement negative control alongside the Basic-damage/Stage-1 tests.

This is supported by rulebook C-07 and the pinned Noivern `PreventDamageEffect`; the updated evidence is in `results/aichi-2026/2026-11/agent7-noivern-covert-flight-public-prevention-projection-gap-20261128.md` and the combined synthesis.
