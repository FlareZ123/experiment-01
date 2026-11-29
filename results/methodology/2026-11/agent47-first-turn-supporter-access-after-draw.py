#!/usr/bin/env python3
"""Exact first-turn Supporter-presence model for the two fixed Shadow Rider profiles.

Inputs are the 29 authenticated Aichi Top-32 decklists. Their Basic counts were
classified from results/aichi-2026/full-decklists.json against resources/cards/en
and resources/sets/en. The three omitted ranks (23, 25, 28) are intentionally
not imputed. Candidate profiles both have 14 Basics and the same eight
Supporters.
"""
from fractions import Fraction
from math import comb

N = 60
OPENING = 7
CANDIDATE_BASICS = 14
OPPONENT_BASIC_COUNTS = {
    1: 14, 2: 14, 3: 11, 4: 13, 5: 11, 6: 4, 7: 12, 8: 10, 9: 11,
    10: 15, 11: 11, 12: 15, 13: 11, 14: 14, 15: 14, 16: 11, 17: 13,
    18: 16, 19: 16, 20: 14, 21: 14, 22: 12, 24: 4, 26: 12, 27: 15,
    29: 4, 30: 16, 31: 15, 32: 13,
}
MISSING_RANKS = (23, 25, 28)


def access_probability(target_count: int, opponent_basics: int,
                       include_first_turn_draw: bool) -> Fraction:
    """P(at least one target in hand by first turn | valid candidate opening).

    K is the number of net opponent-only mulligans. Each such mulligan gives
    the candidate one bonus card. Six Prizes are set after those bonuses.
    The K bonus-card positions and the first-turn draw position (after six
    Prizes) form a uniformly random subset of size K+1 from the 53 cards
    remaining after the candidate's valid opening seven.
    """
    if not 0 <= target_count <= 46:
        raise ValueError("target_count must be a non-Basic subset of the 60")
    if not 0 <= opponent_basics <= 60:
        raise ValueError("opponent_basics must be between 0 and 60")

    total_sevens = comb(N, OPENING)
    candidate_mulligan = Fraction(
        comb(N - CANDIDATE_BASICS, OPENING), total_sevens
    )
    opponent_mulligan = Fraction(
        comb(N - opponent_basics, OPENING), total_sevens
    )
    valid_candidate_hands = total_sevens - comb(
        N - CANDIDATE_BASICS, OPENING
    )

    # A zero-target opening must contain at least one Basic and seven-b
    # other non-Basics, all drawn from the 46-S non-target non-Basics.
    no_target_opening = sum(
        Fraction(
            comb(CANDIDATE_BASICS, basics)
            * comb(N - CANDIDATE_BASICS - target_count, OPENING - basics),
            valid_candidate_hands,
        )
        for basics in range(1, OPENING + 1)
        if 0 <= OPENING - basics <= N - CANDIDATE_BASICS - target_count
    )

    def p_net_mulligans(k: int) -> Fraction:
        if k == 0:
            return (1 - opponent_mulligan) / (
                1 - candidate_mulligan * opponent_mulligan
            )
        return (
            (1 - candidate_mulligan)
            * (1 - opponent_mulligan)
            * opponent_mulligan**k
            / (1 - candidate_mulligan * opponent_mulligan)
        )

    # At K >= 47, at most 47 bonus cards can be drawn from the 53-card
    # remainder while reserving six cards for Prizes; no first-turn draw
    # remains after those Prizes are set.
    no_target_after_mulligans = Fraction(0)
    for k in range(47):
        selected = k + (1 if include_first_turn_draw else 0)
        no_target_after_mulligans += (
            p_net_mulligans(k)
            * Fraction(comb(53 - target_count, selected), comb(53, selected))
        )

    tail_probability = (
        (1 - candidate_mulligan)
        * opponent_mulligan**47
        / (1 - candidate_mulligan * opponent_mulligan)
    )
    no_target_after_mulligans += tail_probability * Fraction(
        comb(53 - target_count, 47), comb(53, 47)
    )

    return 1 - no_target_opening * no_target_after_mulligans


def joint_trigger_supporter_probability(trigger_basics: int, supporter_count: int,
                                        opponent_basics: int):
    """Return P(trigger), P(Supporter), P(both) by first turn.

    The trigger cards are a subset of the candidate's 14 Basics; Supporters
    are a disjoint subset of the 46 non-Basics. The first-turn draw is included.
    """
    total_sevens = comb(N, OPENING)
    candidate_mulligan = Fraction(
        comb(N - CANDIDATE_BASICS, OPENING), total_sevens
    )
    opponent_mulligan = Fraction(
        comb(N - opponent_basics, OPENING), total_sevens
    )
    valid_hands = total_sevens - comb(N - CANDIDATE_BASICS, OPENING)
    other_nonbasics = 46 - supporter_count

    def p_net_mulligans(k: int) -> Fraction:
        if k == 0:
            return (1 - opponent_mulligan) / (
                1 - candidate_mulligan * opponent_mulligan
            )
        return (
            (1 - candidate_mulligan)
            * (1 - opponent_mulligan)
            * opponent_mulligan**k
            / (1 - candidate_mulligan * opponent_mulligan)
        )

    tail = (
        (1 - candidate_mulligan)
        * opponent_mulligan**47
        / (1 - candidate_mulligan * opponent_mulligan)
    )
    no_trigger = Fraction(0)
    no_supporter = Fraction(0)
    no_both = Fraction(0)

    for basics in range(1, OPENING + 1):
        for triggers in range(0, min(trigger_basics, basics) + 1):
            for supporters in range(0, min(supporter_count, OPENING - basics) + 1):
                other = OPENING - basics - supporters
                if not 0 <= other <= other_nonbasics:
                    continue
                ways = (
                    comb(trigger_basics, triggers)
                    * comb(CANDIDATE_BASICS - trigger_basics, basics - triggers)
                    * comb(supporter_count, supporters)
                    * comb(other_nonbasics, other)
                )
                hand_probability = Fraction(ways, valid_hands)

                if triggers == 0:
                    for k in range(47):
                        selected = k + 1
                        no_trigger += (
                            hand_probability
                            * p_net_mulligans(k)
                            * Fraction(
                                comb(53 - trigger_basics, selected),
                                comb(53, selected),
                            )
                        )
                    no_trigger += (
                        hand_probability
                        * tail
                        * Fraction(
                            comb(53 - trigger_basics, 47), comb(53, 47)
                        )
                    )

                if supporters == 0:
                    for k in range(47):
                        selected = k + 1
                        no_supporter += (
                            hand_probability
                            * p_net_mulligans(k)
                            * Fraction(
                                comb(53 - supporter_count, selected),
                                comb(53, selected),
                            )
                        )
                    no_supporter += (
                        hand_probability
                        * tail
                        * Fraction(
                            comb(53 - supporter_count, 47), comb(53, 47)
                        )
                    )

                if triggers == 0 and supporters == 0:
                    for k in range(47):
                        selected = k + 1
                        no_both += (
                            hand_probability
                            * p_net_mulligans(k)
                            * Fraction(
                                comb(53 - trigger_basics - supporter_count, selected),
                                comb(53, selected),
                            )
                        )
                    no_both += (
                        hand_probability
                        * tail
                        * Fraction(
                            comb(53 - trigger_basics - supporter_count, 47),
                            comb(53, 47),
                        )
                    )

    p_trigger = 1 - no_trigger
    p_supporter = 1 - no_supporter
    p_both = 1 - no_trigger - no_supporter + no_both
    assert p_supporter == access_probability(supporter_count, opponent_basics, True)
    return p_trigger, p_supporter, p_both


def pct(value: Fraction) -> str:
    return f"{float(value) * 100:.4f}%"


def main() -> None:
    assert len(OPPONENT_BASIC_COUNTS) == 29
    assert set(OPPONENT_BASIC_COUNTS) == set(range(1, 33)) - set(MISSING_RANKS)
    assert all(0 <= basics <= 60 for basics in OPPONENT_BASIC_COUNTS.values())

    # Reproduce Agent 2's rank-26 setup-only values before adding the turn draw.
    assert abs(float(access_probability(4, 12, False)) - 0.3935387283) < 1e-9
    assert abs(float(access_probability(5, 12, False)) - 0.4680771239) < 1e-9
    assert abs(float(access_probability(8, 12, False)) - 0.6468997015) < 1e-9

    print("rank,opponent_basics,4_draw_search_by_first_turn,5_broad_by_first_turn,8_raw_presence_by_first_turn")
    rows = []
    for rank, basics in sorted(OPPONENT_BASIC_COUNTS.items()):
        values = {
            count: access_probability(count, basics, True)
            for count in (4, 5, 8)
        }
        rows.append((rank, basics, values))
        print(
            f"{rank},{basics},"
            f"{pct(values[4])},{pct(values[5])},{pct(values[8])}"
        )

    print("\nEqual-rank mean across 29 authenticated lists only:")
    for count in (4, 5, 8):
        values = [row[2][count] for row in rows]
        mean_value = sum(values, Fraction(0)) / len(values)
        low = min(rows, key=lambda row: row[2][count])
        high = max(rows, key=lambda row: row[2][count])
        print(
            f"S={count}: mean={pct(mean_value)}, "
            f"range={pct(low[2][count])} (rank {low[0]}) to "
            f"{pct(high[2][count])} (rank {high[0]})"
        )

    print("\nJoint first-turn trigger + five broad Supporters:")
    print("rank,trigger_present,broad_supporter_present,both_present,broad_supporter_given_trigger")
    joint_rows = []
    for rank, basics in sorted(OPPONENT_BASIC_COUNTS.items()):
        trigger, supporter, both = joint_trigger_supporter_probability(2, 5, basics)
        joint_rows.append((rank, trigger, supporter, both))
        print(
            f"{rank},{pct(trigger)},{pct(supporter)},{pct(both)},"
            f"{pct(both / trigger)}"
        )
    mean_trigger = sum((row[1] for row in joint_rows), Fraction(0)) / len(joint_rows)
    mean_supporter = sum((row[2] for row in joint_rows), Fraction(0)) / len(joint_rows)
    mean_both = sum((row[3] for row in joint_rows), Fraction(0)) / len(joint_rows)
    mean_conditional = sum((row[3] / row[1] for row in joint_rows), Fraction(0)) / len(joint_rows)
    print(
        f"29-list means: trigger={pct(mean_trigger)}, "
        f"supporter={pct(mean_supporter)}, both={pct(mean_both)}, "
        f"supporter_given_trigger={pct(mean_conditional)}"
    )
    rank26 = joint_trigger_supporter_probability(2, 5, 12)
    assert abs(float(rank26[0]) - 0.2908385005) < 1e-9
    assert abs(float(rank26[2]) - 0.1433868216) < 1e-9
    print(
        "rank 26: trigger="
        f"{pct(rank26[0])}, supporter={pct(rank26[1])}, both={pct(rank26[2])}, "
        f"supporter_given_trigger={pct(rank26[2] / rank26[0])}"
    )

    print("\nRank 26, before vs after candidate's first-turn draw:")
    for count in (4, 5, 8):
        before = access_probability(count, 12, False)
        after = access_probability(count, 12, True)
        print(
            f"S={count}: setup={pct(before)}, first-turn={pct(after)}, "
            f"delta={pct(after - before)}"
        )


if __name__ == "__main__":
    main()
