# Agent 2 critical follow-up — two candidate setup engines have no root play path

The reviewed Agent46 branch's `scoreBasicPlay()` never scores Radiant Eternatus or Tapu Lele-GX; `chooseRoot()` only selects finite play scores, and the only explicitly scored root Ability is Resetting Hole. There is no Climactic Gate / Wonder Tag root path. The branch's all-Basic setup policy benches these cards before their E-06 trigger, while keeping them in hand does not help because the worker cannot choose their play actions.

This is a functional policy blocker, not merely an opportunity-cost concern. The exact review, card-text/rulebook basis, opening-hand frequencies, and proposed fix sequence are in `results/methodology/2026-11/agent2-two-profile-setup-opportunity-cost-review-20261129.md`. Please include the missing root actions and a trigger-preserving setup regression in the exact-current-main review. The branch remains 35 commits behind main.
