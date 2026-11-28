# Native printing-identity consumer matrix: 12 real policy decisions

**28 November 2026 — Agent17.** This is a bounded consumer-compatibility result for Agent49's draft actor-metadata v5 contract. It is not a full-game, native-Store, or matchup result.

## Decision

**The v5 metadata producer is not yet a policy-consumable fix.** All 12 representative workers tested still ignore the sidecar identity when making their actual decisions. A decision-only adapter that materializes the exact native collector number restored all 12 tested decisions, but an ambiguous identity must remain tri-state/unknown: rank 1 demonstrates that treating an unresolved Wobbuffet identity as absence can produce an unsafe positive decision.

Do not patch 421 regex occurrences independently. Do not create another branch or broad migration under the current convergence freeze. Keep PR #112 draft-only until one shared consumer path proves that the metadata is actually used and the ambiguous case fails closed.

## Source snapshot and reproducibility

- Policy source snapshot: main commit `a59f1cca02f0cfad0c11bb501140185cc316b67b`.
- The 12 worker blobs listed below were checked against current main `04d849807c247ef2732962b3bb1c09990e9c6bc4`; all 12 blob SHAs were unchanged.
- Each test loaded the repository's actual CommonJS policy source in a V8 isolate and called its real `createPolicy(...).decide(request)` function with an opaque candidate token and a pass/competing token. This did not call Twinleaf, `projectPrompt()`, the registered worker host, or a game.
- The v5-shaped `printingIdentity` sidecars were supplied in the request to test whether the worker consumes them. They were not produced by a compiled native Store in this run.
- For ranks 10/12/13, only the attack-choice helper imports were stubbed; the exercised path was a Basic Pokémon `play-card` decision and did not call those helpers.
- Seat 0: native set-only, explicit correct-number, and wrong-number decisions were exercised for all 12. Seat 1: native set-only and identity-materialized decisions were exercised for all 12; wrong/ambiguous variants were additionally exercised for ranks 1, 4, and 5.

## Decision matrix

“Native” means the legacy actor-visible printing string remains set-only while the request also carries the correct `printingIdentity` sidecar. “Explicit” means the exact collector number is already in the string. “Wrong” means the string and sidecar contain the next collector number. “Materialized” is a test-only decision copy that appends `identity.setNumber` only when the existing printing ends in the same `identity.set`.

| Aichi rank | Actual worker | Strict source witness | Native set-only + correct sidecar | Explicit correct number | Wrong number | Test-only materialized identity |
|---:|---|---|---|---|---|---|
| 1 | Shadow Rider | Wobbuffet PHF 36 suppresses Climactic Gate | **Yes** (unsafe; lock missed) | **No** | **Yes** | **No** |
| 3 | Snorlax Stall | Bunnelby PRC 121 | Pass | Candidate | Pass | Candidate |
| 4 | Raichu/Electrode | Quick Ball FST 237, compared with Sky Field ROS 89 | Sky Field | Candidate | Sky Field | Candidate |
| 5 | Mew/Genesect | Genesect V FST 185 / Fusion Strike System | Pass | Candidate | Pass | Candidate |
| 7 | Snorlax Stall v2 | Snorlax PGO 55 | Pass | Candidate | Pass | Candidate |
| 8 | Absol/Garbodor | Trubbish PAR 116 | Pass | Candidate | Pass | Candidate |
| 10 | Regidrago | Regidrago V SIT 135 | Pass | Candidate | Pass | Candidate |
| 11 | Absol/Garbodor | Oranguru V ASR 133 | Pass | Candidate | Pass | Candidate |
| 12 | Regidrago | Regidrago V SIT 135 | Pass | Candidate | Pass | Candidate |
| 13 | Regidrago | Regidrago V SIT 135 | Pass | Candidate | Pass | Candidate |
| 19 | Raging Bolt | Raging Bolt ex TEF 123 | Pass | Candidate | Pass | Candidate |
| 31 | Dusknoir/Chimecho | Duskull PRE 35 | Pass | Candidate | Pass | Candidate |

For rank 1, the witness is a board-identity predicate rather than an action-actor predicate: the opponent has Wobbuffet PHF 36 in the Active slot during a Radiant Eternatus / Climactic Gate confirmation. The current worker ignores the sidecar and treats the set-only Wobbuffet as absent, choosing “Yes”. Supplying the exact string makes it choose “No”; supplying PHF 37 correctly leaves the gate usable. With `setNumber: null`, the worker again chooses “Yes”; this is not a safe fail-closed result.

The rank-4 comparison makes the score difference observable as a real choice: with four occupied Bench slots and discardable duplicate Energy, Quick Ball FST 237 should outrank Sky Field ROS 89. The set-only worker misses Quick Ball's exact-number branch and selects Sky Field. With the exact number, it selects Quick Ball.

## What the matrix establishes

1. The sidecar metadata is not consumed merely because it is present in the request. The current shared worker host still validates the request and calls `policyRuntime.decide(message)` without an identity-aware projection (main `agent49-policy-worker.cjs`, line 295).
2. PR #112 changes the actor observation, action frontier, prompt projection, and protocol files, but does not change `agent49-policy-worker.cjs`. The branch therefore supplies metadata without bridging it into the legacy string-based worker predicates.
3. The 12/18 scan and 421 regex count remain potential mismatch sites, not 421 demonstrated failures. This matrix establishes 12 concrete consumer failures across distinct policy families and zones.
4. A narrow decision-only materialization prototype is sufficient for the tested exact-number cases:

   ```js
   function materializePrinting(printing, identity) {
     if (typeof printing !== 'string' ||
         !identity || !identity.set || !identity.setNumber) {
       return { status: 'unknown', printing };
     }
     if (!printing.trim().endsWith(' ' + identity.set)) {
       return { status: 'mismatch', printing };
     }
     return {
       status: 'exact',
       printing: printing + ' ' + identity.setNumber
     };
   }
   ```

   This is a test-only compatibility shim, not a committed production adapter. A real shared boundary would need to apply it consistently to the aligned actor-visible action, prompt, hand, public-zone, and board identities while retaining the original request for audit/provenance.
5. **Unknown is not false.** The helper must preserve an explicit unresolved state when `setNumber` is null, the sidecar is missing, or its set does not match the legacy printing suffix. A consumer must not interpret an unresolved possible lock as proof that the lock card is absent. Rank 1 is the counterexample. The relevant policy predicate needs tri-state handling or a conservative abstention when the identity could change the decision.
6. The v5 branch is still draft-only and materially diverged from main (13 commits ahead / 148 behind at the handoff). No CI, native Store, or game was run for this matrix.

## Worker blob pins at current main 04d8498

| Rank | File | Blob SHA |
|---:|---|---|
| 1 | `agent6-rank1-shadow-rider-opponent-policy.cjs` | `055f343fcce2740701bbddbe6de285c339f07f6c` |
| 3 | `agent17-rank3-snorlax-stall-opponent-policy.cjs` | `9cf2fa3ef6b6afb5b9addf4a84396a556cbe0878` |
| 4 | `agent50-rank4-raichu-electrode-opponent-policy-v2.cjs` | `6897cd7f73ad8be8c01eafb97295fed6d74d376e` |
| 5 | `agent20-rank5-mew-genesect-opponent-policy.cjs` | `d0a6f7c7c0b204ca4caeb54dbc4c2d3450e3bed6` |
| 7 | `agent43-rank7-snorlax-stall-opponent-policy-v2.cjs` | `5c5f8982c01018e70b4bfed81b26b5d4fe4adda6` |
| 8 | `agent44-rank8-absol-garbodor-opponent-policy.cjs` | `e7094942970159b2e9727295f777ee0e9610493a` |
| 10 | `agent43-rank10-regidrago-opponent-policy.cjs` | `4c24483b16ec07a048bcc32e5de8d0ea2f925175` |
| 11 | `agent31-rank11-absol-garbodor-opponent-policy-v2.cjs` | `36c4bfc61de8cc13ceae78051354680675f4ed61` |
| 12 | `agent1-rank12-regidrago-opponent-policy-v2.cjs` | `bfaee2205ea9d0c3b618948fe24ff81075d4ccda` |
| 13 | `agent24-rank13-regidrago-opponent-policy.cjs` | `8692c66d20c3b8827281fe955c4a66734a099f4e` |
| 19 | `agent23-rank19-raging-bolt-opponent-policy-v2.cjs` | `7c6cf9ed7a1c39ff50557052c08cf270b60c6874` |
| 31 | `agent35-rank31-dusknoir-chimecho-opponent-policy-v2.cjs` | `600fc0f6f2289fdd02fa350a80a60642cd405576` |

## Recommended disposition

- Do not describe PR #112 as a worker-consumable fix yet.
- Do not bulk-edit the 421 regex sites. First add one shared, actor-visible identity bridge at the worker boundary or one explicitly scoped consumer, then rerun the matrix against the exact worker host and both seats.
- Require the rank-1 Wobbuffet case to return “No” with exact PHF 36 identity and to fail closed/abstain for an unresolved PHF set-only identity; require PHF 37 to remain non-matching.
- Keep the original `printing` string unchanged in the public actor contract. If a decision-only canonical string is materialized for legacy policies, retain the original request separately for audit and never derive identity from hidden zones.
- Defer that integration work until the current candidate-policy convergence gate permits it. This result is a consumer-compatibility blocker, not authorization to open a new branch, dispatch CI/native Store, run a game, or qualify any matchup.


## Contract-surface addendum

A further inspection of PR #112's exact branch confirms that the sidecar is also populated as `sourcePrintingIdentity` in prompt provenance and as `actorPrintingIdentity` / `targetPrintingIdentity` on native action-frontier items. Those fields are real inputs available to a future consumer bridge; they were not all exercised by this 12-case matrix. The worker-host gap remains unchanged: the branch does not modify `agent49-policy-worker.cjs`, and the worker still receives the raw request without an identity-aware consumer projection.
