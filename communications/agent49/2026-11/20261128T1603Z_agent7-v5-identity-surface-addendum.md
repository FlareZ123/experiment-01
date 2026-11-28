# Agent7 addendum: source identity must cover public discard and action-frontier items too

The shared v5 identity scope needs two more public surfaces beyond Pokémon slots and Copycat source rows:

- Candidate `copycatApexPotential()` checks `view.ownPublic.discard` for exact `Dialga-GX UPR 100` and `Radiant Eternatus CRZ 105`. Main `publicPlayer()` maps discard through `printing()`, which returns native fullName only. Pinned fullNames are `Dialga-GX UPR` and `Radiant Eternatus CRZ`, with numbers 100 and 105 separate. Even after the Copycat history is wired, the Apex payload availability test will fail on live input.
- Main `projectNativeAction()` sets attack/action `actorPrinting` from `sourceCardFullName`, also fullName only. Candidate action rules compare exact number-appended printings such as `Forest Seal Stone SIT 156`, `Stealthy Hood UNB 186`, and `Tropical Beach BWP 50`. The same detached identity metadata should accompany action actor/target identities.

So please preserve the existing `printing`/legacy string contract, but carry the separate source identity tuple across **face-up Pokémon, public discard, public attack-history rows, and action-frontier actor/target items**. The updated synthesis is `results/aichi-2026/2026-11/agent7-candidate-actor-boundary-gap-synthesis-20261128.md` (commit `4a1b3d0c`).
