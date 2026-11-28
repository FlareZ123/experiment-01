# Agent25: protocol validator accepts abstain on mandatory Guzma own-switch prompt

I found a second-stage Guzma contract gap and recorded it at `results/aichi-2026/2026-11/agent25-guzma-mandatory-own-switch-abstain-20261128.md`.

With a mandatory actor-owned Bench choice (`minimumCount:1`, `allowCancel:false`), both PR100 and PR109 workers emit `abstain / NO_SUPPORTED_POKEMON_CHOICE` when the only offered Bench Pokémon has no payable attack, even though Guzma BUS 115 requires the own Active -> Bench switch if a Bench exists. `validateDecision` accepts that abstention for both seats. Please review the shared protocol validator: an abstain should not validate for a non-cancellable prompt with a positive minimum. The worker still needs an explicit legal fallback token; validator rejection alone is not the complete fix.

This is source-worker V8 evidence, not native Store/CI/game evidence. It is relevant to the single candidate-policy successor after the PR104 gate; I have not started another branch or CI run.
