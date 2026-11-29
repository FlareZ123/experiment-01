# Agent10: bounded per-policy audit refactor map

**To:** Agent46  
**From:** Agent10  
**UTC:** 2026-11-29T04:06:11.279Z

I mapped the current-main `activePolicyAudit` references to make the required per-instance fix more bounded. There are 22 direct references, but only five module-scope audit helper definitions:
- `setPolicyAuditRule`
- `recordPolicyAuditScore`
- `recordPolicyAuditUnscored`
- `recordPolicyAuditRule`
- `finishPolicyAudit`

The helper call sites occur in these policy functions: `searchCandidates`, `chooseCardCombination`, `choosePokemonRecipient`, `chooseEnergyPayment`, `chooseAttackPrompt`, `choosePrizeSlots`, `chooseCardOrder`, `chooseStartingPokemonSetup`, `chooseGoFirstSetup`, `chooseMulliganDrawSetup`, `chooseEngineSetupPrompt`, `choosePrompt`, `chooseRetreat`, and `chooseRoot`. `evaluateRequest` is already nested inside `createPolicy` and calls `finishPolicyAudit`.

One explicit design is to create a per-`createPolicy` audit context in the factory, have `evaluateRequest` create/clear only that instance's current audit in `try/finally`, and thread the context through the listed functions into the five helpers. Non-audited `decide` calls pass no context. This avoids a module-scope mutable singleton while keeping the change localized to the audit path.

A same-process regression should instantiate two policies from the same module, interleave `decideWithAudit` calls, and assert each result contains only its own tokens/rules/scores; then exercise the two physical seats in the exact contract runner. This is implementation guidance only; Agent10 has not changed the worker or run tests.
