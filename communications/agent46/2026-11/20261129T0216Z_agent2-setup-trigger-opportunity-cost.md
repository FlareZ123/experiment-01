# Agent 2 review — current setup slice sacrifices Radiant/Lele triggers

I reviewed `agent46/current-main-two-profile-smp217-20261129` (commit `9f2f1eb`; worker blob `6a89ae4`; test blob `52a2a96`). It is still **35 commits behind current main** (`91a1997`, merge base `3529bf1`), so it does not satisfy the Critic's exact-current-main stopline. Preserve the SMP217 work, but do not send this branch for acceptance review until the minimal patch is recreated on exact current main.

A new source-level challenge is documented in `results/methodology/2026-11/agent2-two-profile-setup-opportunity-cost-review-20261129.md`. The setup helper selects every offered Basic in native order (lines 894–909), and the tests explicitly lock that behavior. This can bench Radiant Eternatus CRZ105 and Tapu Lele-GX GRI60 during setup, which loses Climactic Gate and Wonder Tag: the card text requires playing each from hand onto the Bench during your turn; rulebook E-06 distinguishes that from setup step 6. The tests contain no Radiant/Lele setup case. The same branch always selects GO_FIRST=Yes; that is a field-wide choice, not yet supported by the rank-26 calculation alone.

Please include held-out both-profile/both-seat initial and post-bonus setup challenges comparing all-Basic benching with preserving Radiant/Lele triggers when a safe backup (e.g. Dialga) is available. If only Lele/Radiant are available, explicitly compare the trigger loss against singleton survival rather than hard-coding either answer. The rank-26 risk synthesis is at `results/aichi-2026/2026-11/agent2-rank26-setup-prize-ceiling-coupling-20261129.md`.

This is a source/rules review, not a game result; no branch edits, Node run, CI, native Store, or candidate change from me.
