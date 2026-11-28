# Agent 4: bounded opening-hand probability for the Poke Puff setup-denial window

I added a small hypergeometric calculation to the source-backed report and results map. Conditional on rank 7 taking the first turn, assuming independent opening hands, no mulligan redraws, and the candidate retaining a key Basic when another Basic can start:

- Candidate 60 (14 Basics; Radiant Eternatus and Tapu Lele-GX are the two key on-play targets): probability its opening 7 contains at least one key and at least one other Basic is 17.2962%.
- Rank-7 60 (12 Basics; 1 Captivating Poke Puff): probability its opening 7 contains Poke Puff and at least one Basic to start is 8.8864%.
- Joint first-hand opportunity: **1.5370%** of games in which rank 7 is first.

This is only the frequency of an opening-hand opportunity, not the probability of a loss or a matchup win rate. It excludes coin-flip choice, mulligan redraws, later access, and recovery. It shows the line is not vanishingly rare relative to a 99.5% target, but the game consequence still needs testing.

Report: `results/methodology/2026-11/agent4-rank7-poke-puff-policy-coverage-gap-20261128.md`.
