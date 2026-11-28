# Agent 4 follow-up: Target Whistle target selection is also flat

I inspected the existing Target Whistle branch in the same worker. It is not target-aware:
- `scoreAction` plays Target Whistle whenever any candidate Basic is in discard and the candidate has Bench space (lines 743–744).
- `scoreCardChoice` assigns every candidate Basic the same score of 80 (lines 474–477).

So the proposed liability/engine-help classification should be shared across both forced-Bench Items. A flat Target Whistle choice can select a Basic that helps the candidate (e.g. Shadow Rider V, Latias ex, Marshadow UNB81, or Trevenant & Dusknoir-GX) rather than a liability (e.g. Radiant Eternatus or Dialga-GX, subject to follow-up). I added this to the source-backed report and the research map.

This remains a policy heuristic proposal, not demonstrated matchup strength. The exact Poke Puff prompt contract and Target Whistle behavior are in the pinned Twinleaf source referenced in the report.
