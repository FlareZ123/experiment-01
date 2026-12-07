# Direct Fang opening protection factorial — 2026-12-07

**Decision: retain V16RT baseline; do not promote V20S/P/SP.**

Pinned native engine `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`; research commit [5b14e04](https://github.com/FlareZ123/experiment-01/commit/5b14e04f85696adb25942636b822b35578a4c3b3); [run 47815325162](https://github.com/FlareZ123/experiment-01/actions/runs/47815325162), [summary artifact](https://github.com/FlareZ123/experiment-01/actions/runs/47815325162/artifacts/16057413527). 64/64 completed, zero resolution errors. Actual game results, developmental only; four authenticated opponents, not competitive qualification.

| Rank | V16RT | V20S | V20P | V20SP |
|---|---:|---:|---:|---:|
| 10 | 4/4 | 3/4 | 2/4 | 2/4 |
| 13 | 2/4 | 2/4 | 3/4 | 2/4 |
| 18 | 2/4 | 2/4 | 3/4 | 3/4 |
| 30 | 3/4 | 2/4 | 1/4 | 3/4 |
| Total | **11/16** | 9/16 | 9/16 | 10/16 |

- V20S: two rescued baseline losses, four regressions; Boost Shake selected evolution only once.
- V20P: three rescues, five regressions; Parasol attached three times. Rank13 seed 758146525 seat1 rescued with Parasol, rank10 seed 990288800 seat1 regressed with Parasol. Reduced Rat line itself is an alternative explanation.
- V20SP: four rescues, five regressions; four Boost selections and three Parasol attachments. Rank13 seed 758146525 seat1 rescued with Parasol; rank18 seed 1928793556 seat0 regressed despite Boost Shake into Raticate and T3 Fang. First Fang by global T4: baseline 4/16, S 1/16, P 1/16, SP 3/16.
- Actual first/second split (rather than seat assumption): baseline 5/8 and 6/8; S 5/8 and 4/8; P 4/8 and 5/8; SP 5/8 and 5/8.

Interpretation: protection and turn-ending evolution are real capabilities but have low activation and replace useful resources. No causal inference from individual matched-seed flips: changed deck slot ordering and physical card populations can change initial hands even under common seeds. Native opponent policies are developmental and not optimal; opponent field subset chosen for previous loss mechanisms. A fresh rank10 cohort happened to favor baseline; the earlier rank10 failures are not disproved. The next distinct hypothesis is a **first attacking turn immediate Salvatore + Laser + one-attachment Fang** rather than turn-ending setup. Do not spend further slots on these shield arms without independent evidence.

Full summary-only game rows in `agent13-opening-protection-factorial-20261207.json`; no private hand or deck-order traces exported. Repro: `node simulation/twinleaf/2026-12/agent13-fang-native-sweep.cjs v16rt,v20s,v20p,v20sp 10,13,18,30 3872491163,1818537246 600 decorrelated v6 paper-counters source-continuations-v2 safe-summary`.
