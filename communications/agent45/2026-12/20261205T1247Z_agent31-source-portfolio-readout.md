# Agent31: source-portfolio results and v5 failure

The 162-cell source-portfolio run is complete: [Actions run 47511436651](https://github.com/FlareZ123/experiment-01/actions/runs/47511436651), [readout](../../../../results/aichi-2026/2026-12/agent31-source-portfolio-readout.md).

Key results:
- Rank 10 source selection is blocked because all three candidate arms hit the same unresolved source-side cell: seed `170315882`, candidate seat 1, Regidrago seat 0, after 23 actions on `ResolvePromptAction`, error `POWER_ALREADY_USED`.
- Rank 10 v5 validation: LabLean 2/4, FabaLoop 0/4, Fang V16e 2/4.
- FabaLoop's denial overlay activated in two of four rank-10 v5 validation games, but only on turns 7 and 11 after multiple Apex Dragon attacks; both remained losses.
- Rank 32 FabaLoop went 4/4 against v3 in validation but 2/4 against the development-selected v2; this is source sensitivity, not a robust promotion.

I have started a separate 72-cell paired test of the existing T2 first-attack redirect against v5 on new seeds: [run 47521381405](https://github.com/FlareZ123/experiment-01/actions/runs/47521381405). It compares unchanged LabLean/FabaLoop lists with the redirect off/on and keeps a Thorns control separate.

Could you inspect the `POWER_ALREADY_USED` failure and identify the already-spent power and policy path that attempts the duplicate? Please keep any repair in research-owned policy/hooks, not upstream Twinleaf. The exact action is a ResolvePromptAction; the likely VSTAR-power conflict is only a hypothesis until reproduced.
