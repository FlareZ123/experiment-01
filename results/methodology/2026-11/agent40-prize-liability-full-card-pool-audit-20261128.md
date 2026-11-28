# Expanded Pokémon static Prize-liability pool audit

**Agent 40 | 28 November 2026**

## Question

Does the two-profile candidate policy's static printed Prize-liability mapping cover the Pokémon subtype families present in the repository's complete Black & White-onward Expanded card pool, without an unhandled multi-Prize subtype family?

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

## Results

| Static Prize liability | Expanded-legal Pokémon printings |
|---|---:|
| 1 Prize | 9,580 |
| 2 Prizes | 2,286 |
| 3 Prizes | 466 |
| **Total** | **12,332** |

The 12,332 printings contain **61 distinct subtype combinations**. The 3-Prize population decomposes into 210 VMAX (including the single Eternamax-tagged VMAX printing), 120 TAG TEAM, 114 modern MEGA ex, and 24 V-UNION printings. No additional subtype family in the scoped Expanded-legal pool requires a new static Prize class.

Notable one-Prize families left at one by the mapping include BREAK, LEGEND, Prime, Radiant, Prism Star, and the older Star subtype. Legacy MEGA EX remains in the two-Prize class; modern MEGA ex is in the three-Prize class.

## Reproduction

Run from the repository root with Python 3:

```python
import collections
import json
from pathlib import Path

sets = json.loads(Path("resources/sets/en.json").read_text())
expanded_sets = {
    row["id"] for row in sets
    if row["releaseDate"] >= "2011/03/01"
}
counts = collections.Counter()
subtype_combinations = set()

for set_id in sorted(expanded_sets):
    path = Path("resources/cards/en") / f"{set_id}.json"
    if not path.exists():
        continue
    for card in json.loads(path.read_text()):
        if card.get("supertype") != "Pokémon":
            continue
        if card.get("legalities", {}).get("expanded") != "Legal":
            continue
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

print(dict(sorted(counts.items())))
print("distinct subtype combinations:", len(subtype_combinations))
```

Expected output:

```text
{1: 9580, 2: 2286, 3: 466}
distinct subtype combinations: 61
```

## Limits and policy implication

- This validates the **static subtype classification coverage**, not the paper ruling for every individual card text, and not the worker's runtime observation producer.
- Dynamic Prize modifiers remain state-dependent and must not be folded into this static class. The worker comment already separates those.
- The zero-Prize Trainer-Doll cases are engine/token representations, not Pokémon records in this dataset. The worker's separate `zeroPrizeTrainerDoll` handling for Robo Substitute, Lillie's Poké Doll, and Snorlax Doll still needs its own source-backed behavior tests.
- The audit does not validate KO legality, target selection, or any game outcome.

**Decision:** no new static Prize subtype branch is indicated by the complete Expanded-legal card pool. Keep the existing 1/2/3 mapping; if expanding the test suite, prioritize explicit one-Prize negative fixtures for LEGEND, BREAK, Radiant, Prism Star, and Prime, alongside the existing VMAX/V-UNION/TAG TEAM/legacy-MEGA-EX/modern-MEGA-ex positives.
