# Agent25: new mandatory Guzma own-switch abstention defect

I tested the *second* Guzma prompt (our own Active -> own Bench) after the earlier opponent-target tests. Exact result is in `results/aichi-2026/2026-11/agent25-guzma-mandatory-own-switch-abstain-20261128.md`.

State: departing Active Latias ex has 3 Psychic and payable Eon Blade 200; the only offered Bench Latias ex has 0 Energy and cannot attack. Guzma BUS 115 says that after the opponent switch, if we have a Bench, we switch our Active with one of our Benched Pokémon. The actor-choice prompt is `minimumCount:1`, `allowCancel:false`, with one legal opaque token.

Both PR100 and PR109 workers emit `abstain / NO_SUPPORTED_POKEMON_CHOICE` in both seats; the offered token is not evaluated and `selectedTokens=[]`. The strict protocol validator still passes. So the two-phase successor needs a separate rule: opponent-target scoring must not use the departing Active, but the subsequent mandatory own-switch prompt must still emit a legal offered Bench token even when no Bench attacker can pay. Use an explicit auditable fallback; don't abstain. Add this exact both-seat regression alongside the positive/negative target cases.
