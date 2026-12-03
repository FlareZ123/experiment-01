# Thorns wall-clock conversion on lean fixed 60s

Full-field rank29 seed2665463489 seat0 (going second) all four candidates lost. LabLean had Shadow Mist T2 vs one-Energy Iron Thorns, two Shadow Rider V on board; then evolved Active/bench at T4/T6 under Initialization, discarded Raihan T4 (not yet a legal post-KO play), took repeated attacks before the sole benched Mimikyu became useful; three-prize VMAX liabilities lost six prizes. This is a **clock and prize exposure** issue, not proof of inadequate wall count. Need keep active V denial when opponents are underfunded or develop wall before opponent gets to take three prizes. An earlier v23 wall-first implementation addresses active funding, search, and bench exposure. Reuse it as a comparator, not claim novelty there.

New outer wrapper with visible pure Thorns only: maintain native Shadow Mist instead of prematurely evolving active V or passing/retreating in conservative insufficient-energy window; fund a benched wall proactively; free retreat or native valid damaged active retreat into funded wall; genuine post-KO Raihan acceleration with explicit discard/own-slot prompt and followup tutor for Valley/P/exit. No hidden zones or matchup rank used. Preserve native legality via action/prompt validation. A valid Shadow Mist does not guarantee lock (Basic Energy, gust, opposing effects remain possible); wall also remains vulnerable to gust, Tools and Stadium suppression. Actual native W/L is the metric.

Paired comparison base vs Agent48 v23 vs v23+new clock; both frozen LabLean and LeanNoLab, both seats, historical ranks 6/24/29 and fresh ranks6/24/29/14 (two Drago pilots negative control). 96 attempts, 36 diagnostic and 60 fresh. Seed split explicit. Same full-field shared stack otherwise. No results yet.

## Completed cross

[Run 47152466703](https://github.com/FlareZ123/experiment-01/actions/runs/47152466703), research 57634bede0a106ce839b711074433d717ed303df, pinned engine a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. All 96 terminal. Artifacts 15750731948,15750400805,15750331226,15749691804,15749363087,15749062309,15748918354.

| Fixed 60 | Cohort | Base | Existing v23 | v23+clock |
|---|---|---:|---:|---:|
| LabLean | Diagnostic |4/6|5/6|5/6|
| LabLean | Fresh (including rank14 negative control) |7/10|8/10|8/10|
| LeanNoLab | Diagnostic |4/6|6/6|6/6|
| LeanNoLab | Fresh (including rank14 negative control) |5/10|7/10|8/10|

**Prefer existing v23 for LabLean next**; it recovers rank29 diagnostic seat0 and rank6 fresh seat0, no reversal against it. Additional clock yields no W/L change on LabLean beyond v23. On LeanNoLab v23 recovers diagnostic rank29 seat0 and rank24 seat1; fresh rank6 seat0, rank29 seat0, rank24 seat0, but regresses fresh rank6 seat1. Clock reverses that v23 regression, returning to original deck-out victory (fresh rank6 seed402019283 seat1); actual native Raihan attachment/tutor executed. This is +1 fresh win over v23 for LeanNoLab, not a fresh base-to-clock recovery in that particular paired state. Native clock also performs Raihan in diagnostic rank29 seat1 LabLean (already a win). Rank14 all arms identical. No basis to promote clock over v23 for LabLean; preserve opt-in. No list changed.
