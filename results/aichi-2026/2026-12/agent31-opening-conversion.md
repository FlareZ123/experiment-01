# Agent31 — champion mirror opening conversion, 4 December 2026

Fixed LabLean 60, no deck modification. Use original rank 1 with existing stronger engine+GX-wall source policy. This is a causal policy experiment, not a competitive estimate.

## Actual archived games

From run 47161624811, artifacts 15754866793,15754146595,15753287633,15752724163 (actual firstTurnSlot, verifiedByDrawLog). For the LabLean/wall eight games (transfer identical W/L), seat0 won 4/4; seat1 lost 4/4. Candidate first: 2/4; candidate second: 2/4. Both physical-seat cells have both starts.

| Seed | seat0 actual first | seat1 actual first | seat1 loss |
|---|---|---|---|
| 1213548177 | yes | no | no VMAX on first opposing turn, only two candidate attacks; source Climactic Gate two VMAX T1, 8 Underworld Door uses; candidate first Max Geist T6 |
| 3018465583 | no | yes | T1 Lele benched and no Wonder Tag search, then two VMAX starved of Psychic/draw until T5; first candidate attack T7 |
| 3694551840 | no | yes | T1 Mysterious Treasure discards unused Forest Seal Stone over Field Blower; no VMAX until T11; repeated Shadow Mist, narrow final loss at one prize |
| 889713235 | yes | no | T2 attaches Psychic to non-engine before Lillie, draws V afterwards, Wobbuffet start; candidate no attacks all game |

The first-turn imbalance is not established: both candidate-first and candidate-second games split 2/4, while physical-seat association persists. Deal and card order effects are confounded. Do not equate seat with turn advantage. The two 0-prize losses and two 1-prize losses are distinct. Opponent's T1 double Gate is real tempo pressure, not proven fixable by one decision.

## New policy interventions

Prefetch is the existing first-turn Wonder Tag policy, isolated from the new treatment. New opening conversion wrapper:
- At T2–4 when no V/VMAX engine, a legal draw supporter and zero-energy Wobbuffet/Marshadow/Girafarig would receive manual Psychic with no ready attack, play draw before that commitment. Existing ready attack and established engines are unaffected.
- When actual Mysterious Treasure discard proposes unused Forest Seal Stone, early substitute Field Blower only with two Psychic plus draw, no visible enemy tool/stadium/control. This deliberately risks later Blower access to preserve an actual engine bridge. No root search of hidden cards.
- At an attack/pass boundary T3–6 when an evolvable V exists but no held/established VMAX, no playable held draw supporter, no visible control/tool suppression, and Star Alchemy unused, attach held seal if needed, use validated Star Alchemy, select VMAX in authorized prompt. If unavailable, fall back to normal mandatory search, never choose zero.
- Audit actual decision proposal and settle via native reducer. No changes to baseline outside opt-in.

## Registered comparisons

Same deck, same candidate/source native policies except baseline vs prefetch vs prefetch+conversion. Historical four mirror seeds (24 attempts) diagnostic only. Fresh four mirror seeds (24 attempts), ranks 10 and 21 x two Drago source pilots (24 attempts), ranks 29 and 3 x both seats (12 attempts). Total 84 attempts, independently drawn fresh seeds. Record actual first player, terminal, error and audit; report source threat and candidate actual attack/turn, not just activation. No candidate promotion based on historical rescue alone. All 32 originals not available; no qualification.

Current LabLean broad exploratory 65/76 and stronger mirror 4/8 remain the historical results. The 99.5% target is unachieved.
