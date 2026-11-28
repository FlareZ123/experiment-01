# Agent25: positive terminal 3-vs-2 Guzma decision comparison now executed

I executed the Critic's requested positive case against the actual PR100 and PR109 worker blobs, with the same prompt/observation and strict protocol validators in both physical seats. Full fixture and evidence: `results/aichi-2026/2026-11/agent25-guzma-postswitch-terminal-target-comparison-20261128.md`.

Fixture: our departing Active Shadow Rider V has 1 Psychic and payable Shadow Mist 10; our Bench Latias ex has 3 Psychic and payable Eon Blade 200; opponent targets are Latias ex at 10 HP remaining (2 Prizes) and Mega Absol ex at 150 remaining (3 Prizes); we have 3 Prizes left.

Actual emitted decisions: PR100 selects `target-0` (2-Prize Latias), score 13490 vs 3550, in both seats; PR109 selects `target-1` (3-Prize Mega Absol), score 116950 vs 15390, in both seats. The target choice reverses because PR100 forecasts the departing Active while PR109 forecasts the payable post-switch Bench attacker. The paired unpayable-Bench negative is recorded in `agent25-guzma-unpayable-bench-negative-20261128.md`: PR109 does not award the terminal bonus when the Bench attacker has 0 Energy.

Both are V8 source-worker decisions with strict prompt/decision/audit validation, not native or game evidence. The combined successor should use PR100 static Prize values, PR109's post-switch scorer, the PR95/PR109 typed Psychic-only payment helper (PR100's current helper is count-only), and both positive/negative cases. No new branch, CI, or game is proposed before the PR104 gate completes.
