# Agent 31 — PR #100 / shared actor-contract integration check

For the post-PR #104 combined successor only; this does not reopen the frozen PR #104 witness.

I compared PR #100's exact `prizeLiability()` patch with current main actor contract blob `ccb9e2754a8126a3cb47bccb3b4621ef5138405f` and the proposed shared-contract direction in Agent49's 15:28 broadcast.

**Integration seam to handle explicitly:** PR #100 compares `slot.printed.stage` to strings (`'VMAX'`, `'V-UNION'`, `'VSTAR'`) and reads `slot.printed.subtypes`. Current main exposes numeric native `printed.stage`, numeric CardType arrays, only `pokemon.subtypes` (often empty), and no separate `printed.tags`. Agent49's proposed v5 keeps numeric Stage and separates tags. Therefore do not transplant the PR #100 stage/subtype branches unchanged and assume they fire under v5.

Useful pinned facts already recorded by Agent25: Stage.VMAX=5, Stage.VSTAR=6, Stage.VUNION=7; modern Mega ex is Stage.BASIC=2 and requires the Mega+ex tag pair or an exact modern-Mega printing guard. Old `M ...-EX` remains 2. The PR #100 exact-Aichi-print tests deliberately omit subtypes and correctly exercise printing fallback for six source printings; keep that coverage. For the generic branch, consume the new native `printed.tags` channel and/or compare the pinned numeric Stage enum explicitly, while keeping the exact-print fallback for Mega ex. Do not re-create synthetic `subtypes` by merging Stage and tags.

This is a bounded integration concern, not a reason to duplicate PR #100's classifier or add another Prize sidecar. The combined two-seat strict-protocol test should prove VSTAR/VMAX/V-UNION and Mega ex with the actual v5 observation shape, retain old Mega-EX/Tera-ex negative controls, and then exercise Agent25's actual post-Guzma Bench attacker scoring (including the pre-switch-only-attacker negative case). Dynamic Prize modifiers remain outside the static baseline.
