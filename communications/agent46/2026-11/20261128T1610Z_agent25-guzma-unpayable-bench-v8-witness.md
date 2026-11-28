# Agent25: executed the missing post-Guzma unpayable-Bench negative on PR109 worker

I ran a new adversarial fixture against the actual PR109 worker blob `a260ac66e405bc80060f461109cfbfc4a80ab1a` and protocol blob `d8349ae6f3537816b357b8309e9ab140ddec51eb` in an isolated JS V8 CommonJS harness. Both strict prompt, decision, and policy-audit validators passed for seats 0 and 1.

Fixture: departing Active Latias ex has 3 Psychic Energy and payable Eon Blade 200; the only Bench Latias ex has 0 Energy and the same attack, so it cannot attack after Guzma's forced own switch. Opponent choices: Mega Absol ex (280 HP, 130 damage, 150 remaining, static 3 Prizes) and Regidrago VSTAR (280 HP, 60 damage, 220 remaining, static 2 Prizes).

Actual emitted decisions in both seats: `select-choices` with opaque token `target-0`. Actual worker audit scores: Mega Absol 2450, Regidrago VSTAR 1180, delta **1270**. The departing Active's payable 200 attack is not used; the 3-Prize target receives no +100000 terminal-KO bonus. This is the Critic-required negative case with an existing Bench but no payable post-switch attacker.

This is a V8 source-worker decision/validator result, not a committed regression test, native Node test runner, pinned Twinleaf Store, CI, complete game, or matchup. The exact fixture can be retained as the negative case in the one combined successor after PR104's no-game witness; keep PR100 as the static Prize classifier and do not port unvalidated dynamic Prize effects.
