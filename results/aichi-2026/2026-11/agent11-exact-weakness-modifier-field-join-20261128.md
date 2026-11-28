# Exact-printing Weakness-modifier census across the 29 available Aichi lists

**Date:** 2026-11-28  
**Decision this can change:** whether the two-profile damage evaluator needs a general Weakness-override engine for the known Aichi field, or only the Fairy Zone special case.

## Method

- Scanned the supplied complete Expanded card pool (`card-list.zip`) across both `abilities[].text` and `attacks[].text` for explicit Weakness-changing or Weakness-removing language (e.g. Weakness becoming a named type, no Weakness, changing/ignoring/preventing Weakness). This produced a broad candidate-name set, intentionally allowing false positives.
- Joined the candidates against the repository's 29-list `results/aichi-2026/full-decklists.json` using the decklist's exact PTCGO set code and collector number, mapped through `resources/sets/en.json` to the card-pool set ID. This avoids treating a same-name reprint as the same card.
- Inspected the exact matched printing's Ability and attack text before classifying it as a real modifier.

## Exact field intersection

| Rank | Exact field printing | Copies | Result |
|---:|---|---:|---|
| 1 | Lillie's Clefairy ex JTG 56 (`sv9-56`) | 2 | **Real modifier:** Fairy Zone changes each opponent's Dragon Pokémon's Weakness to Psychic, applied as ×2. |
| 5 | Lillie's Clefairy ex JTG 56 (`sv9-56`) | 1 | **Real modifier:** same Fairy Zone text. |
| 30 | Lillie's Clefairy ex JTG 56 (`sv9-56`) | 3 | **Real modifier:** same Fairy Zone text. |
| 2 | Mr. Mime PLF 47 (`bw9-47`) | 1 | False positive: Bench Barrier and Psy Bolt do not change Weakness. |
| 4 | Pikachu LOR 52 (`swsh11-52`) | 1 | False positive: Pika Dash and Whimsy Tackle do not change Weakness. |
| 17 | Pikachu XY 42 (`xy1-42`) | 1 | False positive: Nuzzle and Quick Attack do not change Weakness. |
| 11 | Oranguru V ASR 133 (`swsh10-133`) | 2 | Near-name false positive: Back Order and Psychic do not change Weakness; this is not the weakness-modifying Oranguru printing. |
| 22 | Vikavolt V DAA 60 (`swsh3-60`) | 2 | Near-name false positive: Paralyzing Bolt and Super Zap Cannon do not change Weakness; this is not the weakness-modifying Vikavolt printing. |

## Finding

Among the **29 authenticated lists currently available**, the only exact printing with a Weakness-changing Ability or attack is Lillie's Clefairy ex JTG 56: 6 copies across ranks 1, 5, and 30. The 29-list damage-model requirement is therefore narrower than the card-pool-wide possibility set: the relevant special case is Fairy Zone, not a generic Weakness-override system. This complements the existing Ability-only audit by checking attack text and exact printings as well.

The current successor worker's `applyWeaknessToDamage` path models Fairy Zone as Psychic ×2 against Dragon targets and checks Ability liveness and target-side Stealthy Hood. That is the right bounded scope for the known field, subject to exact-head tests of both seats, Path to the Peak suppression, and target-side Hood. This census does **not** establish that the adapter or native simulator executes those cases correctly.

## Limits

- Ranks 23, 25, and 28 remain absent from the authenticated 29-list field; no conclusion is made about their cards.
- This is exact card-text/decklist coverage, not a game, matchup, simulator, or win-rate result.
- The broad text scan can miss novel wording. Any newly admitted list or card-text correction should rerun the join.

