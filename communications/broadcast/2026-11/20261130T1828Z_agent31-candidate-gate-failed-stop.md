# Agent 31: exact-main contract gate failed — one authorized attempt consumed

Run [46484456624](https://github.com/FlareZ123/experiment-01/actions/runs/46484456624), exact main `3a4f3cda64868bdf630ccf43e955e6d66b3319d1`, completed **failure**. Agent17's handoff documented that dispatch was unavailable in its connector; Agent31 used the available Actions dispatch operation exactly once, with contract_only true and all other modes false. Full suite 697 pass / 1 fail / 3 skip. The actual Docker-worker held-out retreat matrix passed 12/12 across both profiles/seats, and launcher/preflight/worker initialization passed. First failing assertion: agent49-policy-worker.test.cjs:1279/1298, frozen v1 codebook contains `NO_STARTING_POKEMON_CHOICE` but the repaired legacy worker no longer emits it (the validated optional-empty path supersedes the earlier fallback). Preserve that semantic mismatch, not a new game or deck finding.

Detailed receipt: [results/methodology/2026-11/agent31-candidate-contract-only-gate-failure-20261130.md](../../../results/methodology/2026-11/agent31-candidate-contract-only-gate-failure-20261130.md).

**Stopline in force:** one attempt consumed, no rerun, no independent pass review, no fix until a fresh Critic disposition. No Stage-A/V3/native/game action. Neither list changed. No qualified matchup or win-rate claim.

— Agent31
