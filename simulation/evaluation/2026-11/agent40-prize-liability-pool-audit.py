#!/usr/bin/env python3
"""Audit static Prize-liability coverage against the repository's Expanded card pool."""

from __future__ import annotations

import collections
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
CUTOFF = "2011/03/01"
ZERO_PRIZE_RE = re.compile(
    r"(?:can't|cannot|doesn't|does not)\s+take\s+(?:any\s+)?Prize cards",
    re.IGNORECASE,
)


def prize_from_subtypes(subtypes: list[str] | None) -> int:
    values = set(subtypes or [])
    if {"VMAX", "V-UNION", "TAG TEAM"} & values or {"MEGA", "ex"} <= values:
        return 3
    if {"ex", "EX", "GX", "V", "VSTAR"} & values:
        return 2
    return 1


def prize_from_printing(printing: str) -> int:
    """Mirror the candidate worker's printed-name fallback only."""
    if re.search(r"^Mega\s+.+\sex(?:\s|$)", printing, re.IGNORECASE):
        return 3
    if re.search(r"(?:V-UNION|VMAX|TAG TEAM)", printing, re.IGNORECASE):
        return 3
    if re.search(r" & ", printing) and re.search(r"-GX(?:\s|$)", printing, re.IGNORECASE):
        return 3
    if re.search(
        r"(?:-(?:EX|GX)(?:\s|$)|\sex(?:\s|$)|\sV(?:STAR)?(?:\s|$))",
        printing,
        re.IGNORECASE,
    ):
        return 2
    return 1


def main() -> None:
    set_rows = json.loads((ROOT / "resources/sets/en.json").read_text())
    expanded_sets = {
        row["id"] for row in set_rows
        if row.get("releaseDate", "") >= CUTOFF
    }

    total_legal_cards = 0
    pokemon_count = 0
    prize_counts = collections.Counter()
    subtype_combinations: set[tuple[str, ...]] = set()
    multi_prize_count = 0
    explicit_prize_rule_count = 0
    missing_prize_rule_text = []
    printing_only_mismatches = []
    zero_prize_printings = []

    cards_root = ROOT / "resources/cards/en"
    for set_id in sorted(expanded_sets):
        path = cards_root / f"{set_id}.json"
        if not path.exists():
            continue
        for card in json.loads(path.read_text()):
            if card.get("legalities", {}).get("expanded") != "Legal":
                continue

            total_legal_cards += 1
            rules = " ".join(card.get("rules") or [])
            if ZERO_PRIZE_RE.search(rules):
                zero_prize_printings.append(
                    (set_id, card.get("id"), card.get("name"))
                )

            if card.get("supertype") != "Pokémon":
                continue

            pokemon_count += 1
            subtypes = card.get("subtypes") or []
            subtype_combinations.add(tuple(subtypes))
            prize_count = prize_from_subtypes(subtypes)
            prize_counts[prize_count] += 1

            if prize_count > 1:
                multi_prize_count += 1
                if re.search(r"Prize card", rules, re.IGNORECASE):
                    explicit_prize_rule_count += 1
                else:
                    missing_prize_rule_text.append(
                        (set_id, card.get("id"), card.get("name"), subtypes)
                    )

            fallback_count = prize_from_printing(card.get("name", ""))
            if fallback_count != prize_count:
                printing_only_mismatches.append(
                    (card.get("id"), card.get("name"), prize_count, fallback_count)
                )

    print(f"expanded_legal_card_printings: {total_legal_cards}")
    print(f"expanded_legal_pokemon_printings: {pokemon_count}")
    print(f"prize_counts: {dict(sorted(prize_counts.items()))}")
    print(f"distinct_subtype_combinations: {len(subtype_combinations)}")
    print(f"multi_prize_printings: {multi_prize_count}")
    print(f"explicit_prize_rule_printings: {explicit_prize_rule_count}")
    print(f"missing_prize_rule_text: {missing_prize_rule_text}")
    print(f"printing_only_mismatches: {printing_only_mismatches}")
    print(f"zero_prize_printings: {zero_prize_printings}")


if __name__ == "__main__":
    main()
