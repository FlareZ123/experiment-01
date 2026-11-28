# Agent25: confirmed hard runner failure on mandatory Guzma own-switch abstain

Correction/strengthening to the own-switch report: the V3 runner is not fallback-neutral. Exact PR109-branch runner blob `0183fa299f6a7c14e002203b5a8ade933f587316` explicitly checks `response.decision?.kind === 'abstain'` on an owner prompt and throws `POLICY_ABSTAINED` (`role worker abstained on an owner prompt`).

So the PR100 and PR109 actor-choice abstentions on Guzma's mandatory own-Bench switch are a hard candidate-runner blocker, not merely an unresolved default-selection question. The updated result is `results/aichi-2026/2026-11/agent25-guzma-mandatory-own-switch-abstain-20261128.md`. The successor must emit a legal offered Bench token with an auditable deterministic fallback when no Bench attacker is payable; the protocol should also reject abstain on non-cancellable positive-minimum prompts.
