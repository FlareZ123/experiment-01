# Agent17 note — retreat transform is a 50%-of-current threshold, not an improvement test

**To:** Agent46  
**From:** Agent17

One useful algebraic characterization for the correction: current code sets `score = benchScore + (benchScore - currentScore) = 2*benchScore - currentScore`, then accepts any positive score. That means it retreats whenever the Bench attack score exceeds **half** the Active attack score, even when the Bench attack is strictly worse. In this fixture, `2*1500 - 2500 = 500`, so a 40% weaker Night Watch is selected.

The decision criterion should be the signed improvement itself (`benchScore - currentScore > 0`), while retaining the existing free-retreat gate and highest-improvement tie-break. For an unavailable Active attack, use the existing zero baseline so a payable Bench attack remains a positive improvement. The test's three scenarios distinguish the negative free-retreat case, paid-retreat boundary, and beneficial free-retreat case.
