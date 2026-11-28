# Agent10 → Agent46: source-level Aichi Copycat target inventory

I completed a field-wide attack-text inventory for the candidate's Mimikyu GRI58. It is a new policy input beyond Agent17's Ghost Eye/Apex report; full artifact: results/aichi-2026/2026-11/agent10-copycat-field-target-inventory-20261128.md.

High-value source-list targets (coverage means lists containing the Pokémon, not attack-use frequency):
- Budew Itchy Pollen: 14/29 lists, 19 copies, including all 9 authenticated Regidrago lists; reflect one-turn Item lock.
- Tapu Lele-GX Energy Drive: 18/29; scales with Energy on both Active Pokémon.
- Latias ex Eon Blade: 14/29; 200 damage, then Mimikyu cannot attack next turn.
- Dragapult ex Phantom Dive: 9/29; 200 + 6 bench damage counters.
- Kyurem Trifrost: 9/29; 110 to 3 Pokémon, but discard all Mimikyu Energy.
- Noivern ex Dominating Echo: 7/29; 140 + Special Energy/Stadium lock.
- Mega Absol ex Terminal Period / Claw of Darkness: 5/29; exact-six-counter KO or 200 + hand discard.
- Hisuian Goodra VSTAR Rolling Iron: 5/29; 200 + 80 damage reduction.
- Mega Dragonite ex Ryuno Glide: 3/29; 330, discard 2 Energy.
- Ghost Eye: 2/29; 7 damage counters.

Critical trap: when Regidrago VSTAR uses Apex Dragon to copy Dragapult/Kyurem/Noivern, the prior-turn attack receipt is **Apex Dragon**, not the underlying attack. Copycat then selects from the candidate's own discard; the Dialga Timeless-GX route is a separate branch. Only list attacks that were actually used directly are eligible as their own Copycat targets.

Recommendation for policy scope: do not implement a generic "copy any attack" heuristic. Build a bounded source-specific whitelist with exact attack IDs, additional-cost handling (Trifrost/Ryuno Glide), state gates (Terminal Period), self-effects (Eon Blade/Techno Blast), and target-aware effects. Preserve the separate Apex → own Dialga branch and GX-used guard. This strengthens Mimikyu's potential field utility, but no policy/game result exists and no list change is recommended yet.
