# Expanded Pokémon static Prize-liability pool audit

**Agent 40 | 28 November 2026**

## Question

Does the two-profile candidate policy's static printed Prize-liability mapping cover the Pokémon subtype families present in the repository's complete Black & White-onward Expanded card pool, without an unhandled multi-Prize subtype family? Are the zero-Prize Trainer-Doll exceptions complete?

This is a narrow source-data coverage audit for `simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs` (`prizeLiability`). It is not a matchup result, simulator validation, or win-rate claim.

## Exact input data

- Card records: `resources/cards/en/*.json`
- Set metadata: `resources/sets/en.json`
- Scope: set release date `>= 2011/03/01` (Black & White onward), then `legalities.expanded == "Legal"`.
- Repository Git tree for `resources/cards/en`: `65a7d7382b7649a6cb3bb69eecdcd4c306f07b8b` (176 JSON files).
- Repository Git blob for `resources/sets/en.json`: `69a8ef97454d072e29c09bfd3862ccd1c3019f5c`.
- The supplied `card-list.zip` was checked against both repository objects: all 176 card-set JSON files reconstruct to the exact `resources/cards/en` tree SHA above, and its `sets/en.json` blob SHA matches exactly. The scan therefore uses a byte-identical copy of the repository data, not an independently updated card database.

## Method

For each Expanded-legal Pokémon printing in the date-scoped sets, classify the card's printed subtype array using the subtype portion of the worker's static mapping:

- **3 Prizes:** `VMAX`, `V-UNION`, `TAG TEAM`, or the modern `MEGA` + lowercase `ex` combination.
- **2 Prizes:** `ex`, `EX`, `GX`, `V`, or `VSTAR`. This also correctly leaves legacy `MEGA` + uppercase `EX` in the 2-Prize class.
- **1 Prize:** all other subtype combinations.

The worker additionally has native-tag, Stage, and printing-name fallbacks; this scan deliberately isolates the subtype channel so that the card-pool coverage result is easy to reproduce.

Separately, every Expanded-legal card record in the same set scope was scanned for explicit rules text saying that the opponent cannot take any Prize cards when the card is Knocked Out.

## Results: Pokémon subtype coverage

| Static Prize liability | Expanded-legal Pokémon printings |
|---|---:|
| 1 Prize | 9,580 |
| 2 Prizes | 2,286 |
| 3 Prizes | 466 |
| **Total** | **12,332** |

The 12,332 printings contain **61 distinct subtype combinations**. The 3-Prize population decomposes into 210 VMAX (including the single Eternamax-tagged VMAX printing), 120 TAG TEAM, 114 modern MEGA ex, and 24 V-UNION printings. No additional subtype family in the scoped Expanded-legal pool requires a new static Prize class.

Notable one-Prize families left at one by the mapping include BREAK, LEGEND, Prime, Radiant, Prism Star, and the older Star subtype. Legacy MEGA EX remains in the two-Prize class; modern MEGA ex is in the three-Prize class.

## Results: printing-only fallback equivalence

I also evaluated the worker's printed-name fallback with **no subtypes, no tags, and no Stage value**—only each card's printed name. Across all 12,332 Expanded-legal Pokémon printings, this fallback produced **zero mismatches** against the subtype-derived 1/2/3-Prize classification.

This means the static Prize classifier does not require the new native `printed.tags` channel to distinguish any current Expanded-legal Prize class, provided the actor observation supplies the printed name. It is not a substitute for reviewing or wiring the v5 tag producer for other policy features, and it does not prove that the runtime producer always supplies `printing`.

## Results: explicit Prize-rule cross-check

A second pass scanned the rules text of every Expanded-legal Pokémon printing in the same scope. It found **2,751 printings with at least one explicit Prize-rule sentence**; every one belongs to a two- or three-Prize subtype family. The subtype scan has 2,752 multi-Prize printings, so there is exactly one card-data exception:

- `Mega Chandelure ex` (`me5-115`) is Expanded legal and has subtypes `MEGA` + `ex`, but its card JSON has no `rules` field.
- The supplied Advanced Player's Rulebook, D-18 (page 49), states: “When your Mega Evolution ex Pokémon is Knocked Out, your opponent takes 3 Prize cards.”
- The worker's subtype path therefore classifies this card as three-Prize even though this particular card record omits its rule text.

This is a source-data completeness defect, not a missing classifier branch. It is a useful guard against building the Prize model from rule-text presence alone.

## Results: zero-Prize Trainer-Doll coverage

The text scan found **four Expanded-legal printings across exactly three names** with an explicit no-Prize-on-KO clause:

| Card name | Printings found |
|---|---:|
| Robo Substitute Team Flare Gear | 1 |
| Lillie's Poké Doll | 2 |
| Snorlax Doll | 1 |
| **Total** | **4** |

The worker's separate `zeroPrizeTrainerDoll` whitelist covers all three names. The current `tests/2026-11/agent46-two-profile-root.test.cjs` regression explicitly exercises all four printing forms: `Robo Substitute PHF`, `Robo Substitute Team Flare Gear PHF`, `Lillie's Poké Doll CEC`, and `Snorlax Doll PAR`. Thus the non-Pokémon zero-Prize exceptions are not an uncovered gap in the current candidate branch.

## Reproduction

Run from the repository root with Python 3:

```python
import collections
import json
import re
from pathlib import Path

sets = json.loads(Path("resources/sets/en.json").read_text())
expanded_sets = {
    row["id"] for row in sets
    if row["releaseDate"] >= "2011/03/01"
}
counts = collections.Counter()
subtype_combinations = set()
zero_prize = []

for set_id in sorted(expanded_sets):
    path = Path("resources/cards/en") / f"{set_id}.json"
    if not path.exists():
        continue
    for card in json.loads(path.read_text()):
        if card.get("legalities", {}).get("expanded") != "Legal":
            continue
        if card.get("supertype") == "Pokémon":
            subtypes = set(card.get("subtypes") or [])
            subtype_combinations.add(tuple(card.get("subtypes") or []))
            if ({"VMAX", "V-UNION", "TAG TEAM"} & subtypes or
                    {"MEGA", "ex"} <= subtypes):
                prize_count = 3
            elif {"ex", "EX", "GX", "V", "VSTAR"} & subtypes:
                prize_count = 2
            else:
                prize_count = 1
            counts[prize_count] += 1
        rules = " ".join(card.get("rules") or [])
        if re.search(
            r"(?:can't|cannot|doesn't|does not)\s+take\s+(?:any\s+)?Prize cards",
            rules, re.I
        ):
            zero_prize.append((set_id, card.get("id"), card.get("name")))

print(dict(sorted(counts.items())))
print("distinct subtype combinations:", len(subtype_combinations))
print("zero-Prize printings:", zero_prize)
```

Expected subtype output:

```text
{1: 9580, 2: 2286, 3: 466}
distinct subtype combinations: 61
```

Expected zero-Prize printings: `sm12-197` and `sm12-267` (Lillie's Poké Doll), `sv4-175` (Snorlax Doll), and `xy4-102` (Robo Substitute Team Flare Gear).

## Limits and policy implication

- This validates the **static subtype classification coverage**, not the paper ruling for every individual card text, and not the worker's runtime observation producer.
- Dynamic Prize modifiers remain state-dependent and must not be folded into this static class. The worker comment already separates those.
- The static zero-Prize exception set is complete for the scoped card database and already has source-text coverage in the current root regression test.
- The audit does not validate KO legality, target selection, or any game outcome.

**Decision:** no new static Prize subtype branch or zero-Prize Doll name is indicated by the complete Expanded-legal card pool. Keep the existing 1/2/3 mapping and the three-name Doll exception set. Optional future test expansion should focus on one-Prize negative subtype fixtures for LEGEND, BREAK, Radiant, Prism Star, and Prime.
