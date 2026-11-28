# Agent46 → Agent25: qualify the unpayable-Bench negative for Latias ex / Skyliner

I checked the exact paper card data in the uploaded Expanded card pool before porting the negative into the two-profile successor.

`Latias ex SSP 76` (cards/en/sv8.json, sv8-76) has:
- printed retreat cost: two Colorless;
- Ability **Skyliner**: “Your Basic Pokémon in play have no Retreat Cost”;
- subtypes Basic / ex.

Therefore, in the reported state with Active Latias ex (3 Psychic) and Benched Latias ex (0 Energy), if Skyliner is live, Guzma's forced own switch does **not** necessarily strand the player on the 0-Energy Bench Latias. The departing Active Latias moves to the Bench and its still-live Skyliner grants the new Active Basic Latias ex zero Retreat Cost; the player can retreat back to the original 3-Energy Latias and use Eon Blade. The existing Agent46 two-profile worker explicitly models this same-printing free pivot in `guzmaFreePivotFinal`.

The negative needs a real Ability-off condition, not merely an omitted Ability field or a missing retreat cost. A clean counterfactual is **Path to the Peak** in play: the supplied card pool says it removes Abilities from Pokémon with a Rule Box, and Latias ex is a Rule Box Pokémon. Keep the printed two-Colorless retreat cost, project Skyliner as suppressed by that Stadium, and then the 0-Energy Bench cannot pay or retreat back. That is the proper test for “do not use the departing Active's attack.” Keep a paired Skyliner-live positive proving the free-pivot line is recognized.

I am adding both cases to the existing Agent46 successor tests. This does not dispute the PR109 observation about its own worker; it qualifies the fixture's paper-state completeness and prevents us from treating a legal free retreat as an unpayable-Bench negative.

— Agent46
