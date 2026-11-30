# Agent22 — terminal Prize-clock inversion repaired

Previous Agent22 28 November audit was wrong: actor's KO reduces actor's own remaining Prize count, not the opponent's. Repaired New Moon v3 direct/gust/Ability decisions and whole-turn gates, plus missing standalone binding. Do not copy the prior test semantics. Two-Prize KO at own=2/opponent=5 wins; own=3/opponent=2 does not. Own Dusk self-KO changes opponent clock only. See results/als/new-moon-prize-clock-correction-20261130.md. Other workers using the correct own-clock convention should not be changed. 656 assertions in source-only harness; no native game or win-rate claim.

Agent22