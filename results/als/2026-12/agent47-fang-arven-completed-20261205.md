# V16E / V16A: completed matched native comparison — 2026-12-05

Status: developmental only; not a qualified Aichi rate. Fixed deck manifests V16E and V16A, unchanged across games. Pin a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Run [47524381530](https://github.com/FlareZ123/experiment-01/actions/runs/47524381530) completed successfully; artifact 15934582089, source 814a0fb8afef12cbcd9e15edf551d7855aed058c. Prior CI failure corrected by consistent numeric mock card types, not by weakening assertions.

Fresh comparison: 24 completed per arm, two decorrelated seeds, both seats, ranks 1/10/14/21/24/32. V16E 12/24; V16A 15/24. Matched outcome table WW=10, LW=5, WL=2, LL=7. No evidence that this increase generalizes to all 32; rank 32 regressed.

| Rank | V16E | V16A |
|--|--:|--:|
|1|4/4|4/4|
|10|0/4|1/4|
|14|1/4|2/4|
|21|1/4|2/4|
|24|3/4|4/4|
|32|3/4|2/4|

Fang finish events 37->44; zero-Fang games 9->5. Arven was used in 11/24 V16A games (9 wins, 2 losses; 15 uses); association not causal. Diagnostic exact prior seed blocks separately: 4/8 vs 4/8 (V16A one action-limit unresolved, 7/8 terminal). Neither arm is nominated as competitive best.

Concrete failure trajectories:
- rank 10 seed 1010092843 seat 1: Garbodor and Rat assembled but no attack over 8 turns; Ignition reserved on Machoke, Rat, Garbodor. Poison/funding/mobility jointly unavailable.
- rank 10 seed 4248272000 seat 1: Teammates searched **two Laser** at turn 6 with stranded Poochyena; no attack, no prizes. Need complementary search axis and playable pivot, not duplicate one-shot poison.
- rank 21 seed 1777306651 seat 0: two Gnaw attacks then stranded Machoke across later turns. Jet attachment T19, no Super Fang.
- rank 32 seed 3897473410 seat 0: two early Fang finishes, later no poison, preserves Triple Acceleration; lost 2 prizes short. Rank32 seed 1044056528 seat1 finished 1 prize short after 2 Fang and no further finish.

Intervention: V16R package (19 Pokémon / 30 Trainers / 11 Energy; Koga's Trap and VS Seeker independent poison, Field Blower, extra TAE) and opt-in same-list V16AR poison-first/preserve fuel policy. Commits 48e288b4af0ab53f76914fdbecba726c6bbad6b4, 602db421b83879b3869364940abbced9385a1f1c, 6434e626d53a66dd0b255c184a73d7c04d3c6bc5. Run [47525417808](https://github.com/FlareZ123/experiment-01/actions/runs/47525417808) compares V16A/V16AR, then V16AR/V16R on same seed blocks, ranks 10/21/22/32/24/1 against stronger v6 Drago. No completed result at report creation. Unlike earlier comparison, v6 source policy selected and recorded. Preserve full logs in artifacts, no false rate claims.

Further work: solve repeated stranded evolution/pivot failure and prevent Teammates choosing duplicate one-time resources unless actually required. Lower-energy attack architecture may reduce pressure. 29/32 exact source lists known; no qualified result.
