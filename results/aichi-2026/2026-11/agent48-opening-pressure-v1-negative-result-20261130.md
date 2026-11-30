# Agent 48: native rank-6 trace exposes premature Wobbuffet pivot

## Scope

Developmental generic-opponent full games only. Rank 6 authenticated Iron Thorns list, seed 20261130, candidate seat 0, opponent first. All three candidate lists fixed before these runs. Pinned Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05.

- Generic pilot: [run 46511931672](https://github.com/FlareZ123/experiment-01/actions/runs/46511931672), research 299701ba4767e11696e3fa5ee77b460f14b686ec, full-state artifact 15422403492.
- Candidate early-pressure v1: [run 46513464564](https://github.com/FlareZ123/experiment-01/actions/runs/46513464564), research 564eaad88a6808974d06951e1547145317394111, full-state artifact 15424160856.

| Arm | Generic: outcome / turns / candidate attacks | Pressure v1: outcome / turns / candidate attacks |
|---|---|---|
| Lockbridge | loss / 23 / 1 | loss / 15 / 0 |
| Direct Horror | win / 26 / 8 | loss / 19 / 0 |
| Mew Relay | loss / 45 / 2 | loss / 33 / 2 |

All six native matches ended with complete captured traces, not capped. Native simulation successes do not establish paper equivalence or pilot competence.

## Actual game mechanism

- Generic, turn 2: Lockbridge and Direct start Clefairy ex + Mimikyu GRI; Relay starts Lele-GX + Girafarig. Each holds two Mysterious Treasure, finds Psychic Energy through Fog Crystal, attaches to its active, then passes. No V engine assembled. Opponent's turn 3 Crushing Hammer removes the Energy. Opponent first Volt Cyclone on turn 5.
- Direct's generic win arises from later repeated Full Moon Rondo after Clefairy reaches two Energy. Opponent stops attacking after turn 13. Neither Horror House nor Mew attack occurs; this win is **not evidence for the Horror package**.
- v1 pressure, Lockbridge and Relay: on turn 2, spend both Treasure (target Wobbuffet then V), deploy, find one Psychic and attach it to the old active, retreat to Wobbuffet. End turn with one/zero cards in hand, no Energy on either Wobbuffet or V. Turn 4 evolve into VMAX but no Energy in hand; turn 5 Thorns KOs Wobbuffet. Promote VMAX with zero Energy into Initialization; engine stalls. The legal pivot was strategically premature.
- Direct v1: Wobbuffet not found at first real search, fall back to V, then repeat an absent singleton search on turn 4. End turn 4 with empty hand. Failure to use existing known Prize information is costly.

## Decisions for next tests

1. Preserve original v1 code/branches. v2 caps blind search when hand is small, avoids discarding the only meaningful draw/energy/engine resource, carries forward known absent targets until Prize-count changes, gates Wobbuffet pivot on a real hand/engine payoff, and adds a targeted Basic Psychic Energy search.
2. Against Thorns use a different physical one-Prize wall: Mimikyu PAL 97 (Safeguard, 70 HP, Ghost Eye places seven counters for PC). Its non-Rule-Box Ability is not suppressed by Initialization. Ghost Eye bypasses damage-only defenses and Spiky Energy's damage-trigger response. Thorns-only ranks 6/24/29 have energy removal, gust and forced-bench effects; wall is not a guaranteed win. Compare [one wall + second Float Stone](agent48-safeguard-1-lockbridge-v1.json) and [two walls + second Float Stone, no Radiant Eternatus](agent48-safeguard-2-lockbridge-v1.json).
3. Targeted mechanic seed 20261133 is preselected from the documented physical shuffle for Mew FCO, Psychic, a search route, and a going-second opening. It is for demonstrating borrowed Horror House, **excluded from any estimate of game strength**. A separate seed panel must be selected independently of results.

This is a negative playing-policy result and a new deck hypothesis, not a nomination. Missing original ranks 23/25/28 and competent opponent policies remain unresolved.
