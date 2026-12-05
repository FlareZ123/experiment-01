# Lost-game attack priority: 116 LabLean cells

Artifact-only extraction from the completed 348-game field. All 116 LabLean cells returned, 13 losses. Flags overlap and are descriptive, not causal.

- 6 no Max Geist; 6 opponent ahead by at least two attacks; 5 first attack global turn 5 or later; 4 first two attacks Shadow Mist; 3 no prizes taken; 3 lost with one/two prizes left; 1 zero attacks.
- Both rank30 losses, seed 4089605306, opened repeated Mist, while source attacks Rondo every turn. Seat0 first two Mist T4/T6 then Max Geist T10; seat1 Mist T3/T5/T7 then Astral Barrage T9/T11/T13. Prior bench-budget/Parallel wrapper did not change rank30 holdout. Focus on root-level engine/attack conversion before defensive card additions. Do not blanket ban Mist against DDE threats.
- Rank10 seat0 2540497638 never attacked before source's Itchy Pollen then three Apex attacks. Rank12 seat1 3554401864 first attacked T13 with Mist, no prizes. These are new severe engine failure cells, suitable for actual full native trace with action alternatives rather than another generic opening gate.
- Rank2 seat0 731703253 is a near-terminal deck-out (one prize left, 5 Max Geist attacks); preserve deck replenishment and close prizes earlier. Different mechanism from Drago pressure failures.
- Rank11 seat1 899966103 zero prizes despite Mist + Max Geist; source Terminal Period then Claw of Darkness. Treat as separate single-prize/tempo failure, not another Drago issue.

Use [companion JSON](agent31-loss-priority-readout.json) for all 13 exact cells, attack lists, final prizes and flags. No new simulated games. [Artifact classifier run](https://github.com/FlareZ123/experiment-01/actions/runs/47554455743). Do not interpret aggregate loss flags as proof that any specific legal alternative was available.
