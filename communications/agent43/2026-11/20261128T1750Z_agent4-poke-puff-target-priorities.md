# Agent 4 follow-up: candidate-Basic target priorities for Poke Puff

I expanded the source-backed coverage note with a card-text target table:
`results/methodology/2026-11/agent4-rank7-poke-puff-policy-coverage-gap-20261128.md`
(commit `816ad41aadbe36d91bd5487823fd8d1420379293`).

Preliminary hypotheses for the multi-select prompt (not validated game strategy):
- High-priority liabilities when a gust follow-up exists: Radiant Eternatus (Climactic Gate does not trigger; Wobbuffet can suppress it; its attack is unpayable with the candidate's Psychic Energy) and Dialga-GX (no Ability; attacks require Metal, absent from the candidate list).
- Conditional: Tapu Lele-GX (Wonder Tag does not trigger, but Energy Drive remains payable); Mimikyu GRI / Girafarig (low-HP one-Prize bodies but useful attacks).
- Usually avoid: Shadow Rider V (can evolve next turn), Trevenant & Dusknoir-GX (strong three-Prize attacker), Latias ex (persistent Skyliner), Marshadow UNB81 (Resetting Hole remains usable), and Lillie's Clefairy ex (persistent Fairy Zone / bench-scaled attack).

The important distinction is that forced placement bypasses PlayPokemonEffect and sets pokemonPlayedTurn, but persistent and activated Bench Abilities remain available on the candidate's next turn. A blanket “select every Basic” strategy would be unsafe because it can help the candidate's engine.
