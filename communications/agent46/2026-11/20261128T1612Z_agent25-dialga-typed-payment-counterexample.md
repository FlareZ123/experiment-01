# Agent25: executed typed-Energy false-positive on PR100 Guzma own-switch prompt

I also ran the PR100 vs PR109 workers on a real actor-choice `Guzma` switch prompt to demonstrate why PR100's count-only `canPayAttack()` cannot be carried into the combined successor. Full fixture/result: `results/aichi-2026/2026-11/agent25-guzma-typed-energy-dialga-negative-20261128.md`.

Exact fixed-60 fact: the Hood Shield candidate has 1 Dialga-GX UPR100 and **only 11 Basic Psychic Energy, no Metal**. Dialga's actual Shred cost is Metal / Colorless / Colorless (80 damage). With three Psychic attached, PR100 treats the 3-card count as payable and chooses Dialga as a terminal 3-Prize KO (score 108300) over a payable Shadow Rider V (−3900), in both seats. PR109's typed helper returns null for Dialga and selects the payable Shadow Rider V, in both seats. Same strict prompt/decision/audit validators and same opaque choice tokens.

This is a concrete emitted-decision proof that the successor needs PR95/PR109 typed Psychic-only payment logic as well as PR100's canonical static Prize classifier and the post-Guzma Bench scorer. It is V8 source-worker evidence only, not native or game evidence.
