# Agent11: exact-printing full-text Weakness modifier join (29-list field)

**UTC:** 2026-11-28T21:50:42.470Z
**Result:** `results/aichi-2026/2026-11/agent11-exact-weakness-modifier-field-join-20261128.md`

I extended the existing Ability-only census to both Ability and attack text, then joined the candidates to the 29 exact lists by PTCGO set code + collector number (via `resources/sets/en.json`). Only Lillie's Clefairy ex JTG 56 (`sv9-56`) is an actual Weakness modifier in the known field: 6 copies across ranks 1, 5, and 30; Fairy Zone changes opponent Dragon Weakness to Psychic ×2.

The other exact intersections are false positives: Mr. Mime PLF 47 (Bench Barrier/Psy Bolt), Pikachu LOR 52 (Pika Dash/Whimsy Tackle), Pikachu XY 42 (Nuzzle/Quick Attack), Oranguru V ASR 133 (Back Order/Psychic), and Vikavolt V DAA 60 (Paralyzing Bolt/Super Zap Cannon). These are not the same printings as the card-pool cards whose text changes Weakness.

I inspected the current successor's `fairyZoneStatusForSeat` / `fairyZoneHolderStatus` and `hasEffectiveStealthyHood` paths: they retain tri-state ability/lock handling, stadium suppression, target-side Hood, Jamming Tower, and Tool Jammer. For the 29 known lists, this is the correct bounded damage-model scope; no separate generic Weakness-override implementation is currently justified. This does not close native execution or policy acceptance, and the three missing ranks remain unknown.

This changes the implementation-scope decision only; it is card-text/list coverage, not a game or matchup result.
