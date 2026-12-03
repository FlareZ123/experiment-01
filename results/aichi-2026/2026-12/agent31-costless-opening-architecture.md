# Costless opening access — LabLean structural alternatives (2026-12-03)

## Why this experiment

LabLean's full available-field screen won 65/76 but rank32 only 1/4. The remaining shared rank32 opening loss (seed 3859634374, candidate seat0, Drago v2/v3) had no Calyrex V, Fog Crystal or Treasure in seven plus draw; opponent N preceded a second no-host turn. This experiment targets the lack of actual first-turn bodies, not another connector-priority tweak to a hand with no connector. The previous fourth-Treasure LeanNoLab screen was worse than LabLean; do not repeat it.

The costless direct-Bench channel preserves Fog Crystal for Psychic Energy and Mysterious Treasure for evolution/other eligible targets. Nest Ball SVI181 and Battle VIP Pass FST225 are marked Expanded legal in the supplied English card database (SVI181 rules: search a Basic and put it on Bench; FST225 rules: first own turn only, up to 2 Basics onto Bench). This route does not trigger hand-entry Abilities such as Wonder Tag. Neither addition spends a Supporter or hand discard. Both compete for Bench space, and VIP is dead after the first turn. Paper legality certification for the entire candidate remains open.

| Arm | Changes vs LabLean | 1 V access | 2 V access |
|---|---|---:|---:|
| LabLean | unchanged | 83.20032% | 46.79587% |
| [NestOne](agent31-lean-nest-one-v1.json) | -Lab +Nest | 85.81168% | 51.77003% |
| [Nest2](agent31-lean-nest-two-v1.json) | -Lab -Hood +2 Nest | 88.06607% | 56.51028% |
| [NestVIP](agent31-lean-nest-vip-v1.json) | -Lab -Hood +Nest +VIP | 88.06607% | 58.75701% |

Calculations: exact count-weighted seven-card hands conditional on at least one Basic, plus first draw and six unseen prizes, using [script](../../../scripts/agent31-opening-access-exact.py). Search counts assume the discarded-card cost, target availability beyond prizes, Bench access, and Item play are otherwise feasible. All V access routes are counted as interchangeable; the calculation is an optimistic access ceiling, not AMR, engine setup probability or W/L. Exact rank32 historical deal cannot be held fixed between changed lists. Changes to manifests alter physical shuffle; matched seeds are not identical hands.

NestOne isolates the rare-activation Lab slot; Nest2/NestVIP also trade the second Hood (a genuine loss of tool redundancy) for another opening connector. Retain all 4 V/4 VMAX, 2 Safeguard Mimikyu, 2 Float, 3 Lillie, 12 Psychic and original gust/mobility tools. We considered a Nest+Squawk alternative with the same cuts. Optimistic no-V/no-search Squawk window occurs only 2.72830% of starts and adds 2.21381 percentage points to its direct 85.62300% one-host access (87.83681% combined), below two Nest's 88.06607% even before ability lock, discard cost and two-prize exposure. This narrow result does not rule out broader Squawk policies; defer that arm.

## Native comparison

New candidate-only overlay uses visible hand/board, native validation and authorized direct-Bench search prompts. Establish one V, then reserve a second when bench geometry permits; prioritize Safeguard instead vs visible pure Thorns. Preserve at least one free slot for hand-entry/mobility support on optional development. Prefer expiring VIP. No hidden-deck reads at root, no upstream edits. All arms use the same v15/v16/v17/v19, wallRecursionV18/wallEscapeV20/wallFirstV23, thin opening/exit tool/denial/draw access, energy prompt, Lab, wall response, Rondo and terminal gust stack. The costless overlay is inert when no new Items are held. LabLean is replayed with the newer prospective policy, not pooled with the earlier 65/76 result.

Fresh: 12 ranks (3,6,7,8,10,13,14,15,21,24,29,32), both physical seats, Drago v2 and v3 on all 5 Drago ranks, Thorns v4 and stall v1 where available. 136 attempts (34 per arm). Historical rank32 seed is a separate 16-game diagnostic cohort with full readable state traces. Use fresh rank-specific seeds, preserve unresolved as unresolved; summarize rank/pilot and paired cross-pilot survival, not a field estimator. All 29 available originals remain important; this is a failure-heavy screen before a full-field comparison.

**Status:** registered manifests, analytic result, native overlay and planned CI. No native results claimed yet. Missing originals 23/25/28 and opponent-policy competence still unresolved.
