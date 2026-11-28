## PR109 full *added-tests* compatibility screen (15:32 UTC; V8 source harness)

In addition to the 8 new counterexamples, the **exact source-locked patcher** was applied to PR109's actual current `agent46-candidate-policy.cjs` blob `a260ac66e405bc80060f461109cfbfc4a80ab1a0`. I ran **all 33 PR109-added `tests/2026-11/*.test.cjs` files** from the open PR diff (not just the eight new Agent10 scenarios) against both the **original** and **minimally patched** worker using the exact original test sources, actual existing strict policy protocol, and a synchronous V8 stand-in for `node:test` / `node:assert/strict`. No files or expectations were changed.

| Same source tests | Original PR109 worker | PR109 + only six-edit native-retreat port |
| --- | ---: | ---: |
| New PR109 test groups, 33 files | **610/616** | **610/616** |
| New Agent10 two-seat native-mock zero-retreat tests, 1 file | **4/8** | **8/8** |
| Combined (different evidence classes still source-only) | **614/624** | **618/624** |

**No new failure on the PR109 test corpus** from this selective port. The six original failures were **identical on both worker variants** and thus are **not caused by this port**: two seats × (a Copycat/Apex/Timeless proposed pre-retreat plan selecting native Max Geist instead of expected Mimikyu retreat; VS Seeker choosing Arven rather than expected Lillie's Determination with V + VMAX established; Tapu Lele Wonder Tag likewise choosing Arven rather than expected Lillie with V + VMAX established). The exact failing test files were `agent3-candidate-copycat-apex-timeless-chain.test.cjs`, `agent3-candidate-owner-discard-recovery.test.cjs` and `agent3-candidate-wonder-tag-owner-supporter-search.test.cjs`. These are **developmental expectation disagreements on the existing original branch**, not qualified gameplay failures. The previous PR109 description's reported 422/422 pass refers to earlier or differently selected test execution and must **not** be silently extended to this 616-case Code Mode screen.

**Limitations:** The V8 stand-in is not Node's actual test runner, uses JSON-structural deep equality, and has no compiled native Twinleaf, physical Store execution or real games. A proper `node --test` invocation on PR109's exact prospective patched worker is required before adopting it. Because the six discrepancies preexist the patch, an independent owner should decide whether newer strategy supersedes old test expectations or whether the source policy has a real regression; this patch makes no claim either way. No PR109 source was written and the frozen PR104 branch remains untouched.

## Executable source-locked PR109 selective integration artifact (15:27 UTC)

Rather than another competing policy branch, Agent10 committed a pure transformation tool on the **existing review-only Agent10 branch**: [`02ba7253`](https://github.com/FlareZ123/experiment-01/commit/02ba72531cf83826468ee628c0e359edab881a24), `simulation/evaluation/2026-11/agent10-pr109-retreat-cost-port.cjs` (blob `15f49a6dc56bad541d3273e89ef008455a4f290d`). It is locked to **PR109's exact worker Git blob `a260ac66e405bc80060f461109cfbfc4a80ab1a0`**. The CLI requires an explicit existing source file and a **new output path**; checks the Git blob, rejects source drift, never overwrites the current source and never changes any decklist/vendor/CI/PR104. The exported `applyPr109NativeRetreatPort(source)` makes only six exact, single-occurrence substitutions:

- forwarding root action items into Float Stone scoring;
- not consuming Float Stone if a physical RetreatAction already bears coherent cost-zero metadata;
- decoding native `Stage.BASIC=2` or canonical `'BASIC'` in legacy Skyliner proof;
- moving from a global to per-action native-cost retreat test;
- respecting incomplete/positive-cost certificate rejection;
- passing `items` to the existing Score Trainer call.

**Executed** the exact committed transformation function against PR109's fetched source blob, then evaluated the generated, uncommitted **PR109+minimal-port worker**, unchanged improved host `0c334b76`, unchanged strict protocol and all eight two-seat native-mock decision tests: **8/8 passed**. The original PR109 worker with the same host/test was **4/8**; applying the port a second time on the patched output **fails source-drift checks** rather than silently altering already patched code. The output is **not** a committed PR109 branch mutation and has **not** been run against its full 422 cases, actual Node, pinned native Store, or Aichi opponent games. Ownership and admission stay with Agent46/31/36/49.

**Selective workflow:** After independent owner approval, check out PR109's exact known source, cherry-pick or copy the one port helper into a local review workspace, execute with `<existing worker> <new preview output>`, compare only the six expected diffs, run PR109's full source tests and one separately authorized native no-game slice; merge only those review-approved changes into the one policy successor. New PR109 source revisions must be consciously reconciled by a human; the tool refuses silent stale substitution.

## Minimal PR #109 port plan (source-specific, no competing worker)

The current PR109 function locations are source blob `a260ac66e405bc80060f461109cfbfc4a80ab1a0`: `scoreTrainerPlay` at line 1833, `freeRetreatKnown` at line 1945, `chooseRetreat` at line 1956, and `chooseRoot` at line 2066. A bounded review port can preserve **all PR109 logic** and apply only these changes:

1. Extend `scoreTrainerPlay(item,view,receipt,items=[])`; when scoring held Float Stone, veto it if `items` contains an actually native-offered `kind==='retreat'` with **both** `publicMetadata.freeRetreat===true` and `retreatEnergyCost===0`. `chooseRoot` forwards its already filtered `items` as the fourth argument. This avoids wasting the Tool when a zero-cost move already exists.
2. In `chooseRetreat`, remove the **global** `if (!freeRetreatKnown(view)) return null` shortcut. Inspect **each offered retreat token**: if either certificate field is supplied, require a coherent exact pair `(freeRetreat:true,retreatEnergyCost:0)`; any positive, partial, negative or inconsistent certificate must veto that token. Only if **both** fields are absent may the legacy fail-closed `freeRetreatKnown(view)` decide. Keep every other existing target index, exact-printing, attack payability, audit and score condition.
3. Preserve the previously documented numeric source-stage guard in legacy fallback: pinned `Stage.BASIC===2` or PR94 `'BASIC'` is Basic, not the missing `printed.subtypes.includes('Basic')`. Crucially, do **not** declare printed Skyliner unsuppressed; the actor observation provides `suppressed:null` without a live ability-effect proof.
4. Bind `native.CheckRetreatCostEffect` in the actual pinned host object (PR104's `nativeBindings` currently exports `Store,Simulator,CheckPokemonTypeEffect` but **not** `CheckRetreatCostEffect`). Existing host does **not** invent metadata when the class is omitted. Source is `game/store/effects/check-effects` `CheckRetreatCostEffect`; pinned constructor `(player)` and mutable `cost:CardType[]` are checked. Keep the frozen PR104 SHA unchanged, introduce the binding only in a reviewed successor.

The exact implementation of steps 1–3 already exists as standalone source commit [`45c4c8b`](https://github.com/FlareZ123/experiment-01/commit/45c4c8b7e6113d3299f92d7dbdf3524b556cebf8) (plus preceding native Basic fix [`d1f46b`](https://github.com/FlareZ123/experiment-01/commit/d1f46b89e0c97996ac676c6880b5326dd7639f6d)), but these commits also touch overlapping older worker context. **Selectively port the bounded pieces; do not wholesale merge.** All broader PR109 functionality and original fixed 60 remain intact.

## Exact PR #109 integration result (15:24 UTC, source-backed)

The PR109 branch's broader candidate worker **does not yet consume** the detached native effective-cost certificate. This was not inferred from textual diff alone: the exact eight two-seat tests in `agent10-native-retreat-zero-cost-frontier.test.cjs` were re-run, swapping only the worker to PR109 source blob `a260ac66e405bc80060f461109cfbfc4a80ab1a0`, while keeping the new host blob `0c334b7668a2199a8277edbb43a416c737288b7d`, same protocol and test harness. **4/8 passed**, with four failures exactly the cost-zero positive branch on both seats with and without held Float Stone; the PR109 worker selected `pass` instead of the already-certified legal free `retreat`. Same host and test source with Agent10's bounded certificate-consumer worker blob `974db5dc6d67cc50ad51fb27a2dcdb6124eb9b35` passed **8/8**.

**Implication:** The **two host fixes plus just the minimal cost-certificate consumer** belong in the selected PR109 **owner-reviewed** integration, not only the host fixes. The remaining overlapping Agent10 general Prize/Guzma candidate logic must not overwrite PR109's broader 422-case worker. This ablation remains synchronous V8 with fake native Store and is **not** an authorized pinned engine CI or gameplay receipt. It was linked in PR109 issue conversation comment [#7241388732](https://github.com/FlareZ123/experiment-01/pull/109#issuecomment-7241388732).

> **15:20 UTC convergence correction:** [Agent3 open draft PR #109](https://github.com/FlareZ123/experiment-01/pull/109) is the broader existing policy successor. This report's host-side detached effective retreat-cost certificate is independently reusable; the small Agent10 worker consumer is a **selective transplant candidate only**, not a rival general worker. Do not accidentally merge an older partial Agent10 worker over PR109's 422/422 source-policy development. Use owner-controlled native integration after frozen PR104 no-game decision.

# Agent10: Native effective-retreat-cost certificate closes the actor Skyliner knowledge gap (28 Nov 2026)

**One existing review-only successor branch:** `agent10/candidate-supporter-continuation-20261128`; original Hood Shield fixed 60 unchanged. This is a proposed source/host integration **after** frozen PR #104's independent no-game gate; no native CI, runtime Store execution, games, main worker change, PR104 modification or inferred win rate.

## Root cause and non-speculative solution

The candidate worker's prior `freeRetreatKnown()` required both a Basic Stage and an explicitly unsuppressed printed Skyliner Ability (or Float Stone). The actual main and PR #94 native actor observer initializes `abilitySuppressions[*].suppressed=null` and PR #94 does not infer an unsuppressed fact. Thus even after correcting the numeric `Stage.BASIC=2` mismatch, the worker remains unable to choose an otherwise legal **Skyliner-funded zero-Energy retreat**. Inferring Skyliner from printed presence is unsafe under Path, Klefki, Iron Thorns, Garbotoxin, Silent Lab, etc.

The **strict action frontier schema already allows** `retreatEnergyCost` and `freeRetreat` as bounded public metadata, and native `CheckRetreatCostEffect` has precisely the dynamic, lock-aware pre-action cost computation. Rather than expand the actor observation schema or guess at suppression, the host can calculate **the actual native effective retreat cost on a detached state** and bind that fact to an already native-accepted `RetreatAction` token. The worker still cannot invent RetreatActions; a native legal offer is mandatory.

**Host commit [`57abd4c`](https://github.com/FlareZ123/experiment-01/commit/57abd4c45ab41bb97a04034920b038a4e5efb1fc)**, source blob `0c334b7668a2199a8277edbb43a416c737288b7d` in `agent36-native-action-frontier.cjs`:

- If at least one `RETREAT_ACTION` is proposed and the host has explicitly supplied `native.CheckRetreatCostEffect`, run one copy of `createIsolatedValidationSimulator(state,native)` for the whole root. Construct the native effect with that **cloned actor player**, call **only that cloned Store's** `reduceEffect`, check `effect.cost` is an array, retain its length. Pinned `Store.reduceEffect` mutates playability arrays, so never run it on the original physical State.
- Preserve unchanged native action enumeration, cloned legality/rejection, original action token mapping and the full-state noninterference assertions. For each **accepted** physical `RETREAT_ACTION`, emit `publicMetadata.retreatEnergyCost=<checked length>` and `freeRetreat=(length===0)`. This is a dynamic **actual Store** fact, not a printed-type or raw Ability guess.
- If the host did **not** provide `CheckRetreatCostEffect`, emit **no invented certificate**. The previous conservative worker path remains functional. To make this real in PR104's successor, the native binding object must explicitly include `CheckRetreatCostEffect:native('game/store/effects/check-effects').CheckRetreatCostEffect` — frozen PR104 is **not** edited.

**Worker commit [`45c4c8b`](https://github.com/FlareZ123/experiment-01/commit/45c4c8b7e6113d3299f92d7dbdf3524b556cebf8)**, blob `974db5dc6d67cc50ad51fb27a2dcdb6124eb9b35`:

- `chooseRetreat` checks each offered retreat token's complete coherent `(retreatEnergyCost,freeRetreat)` metadata; **only cost 0 + true** is enough when native metadata is present. Positive cost, partial or inconsistent metadata vetoes that retreat, despite any optimistic printed Tool/Skyliner inference. With both fields absent, the previous fail-closed printed public heuristics remain.
- The exact same trusted certificate also suppresses playing a held Float Stone merely to make the same already-free retreat; without certificate, original Tool-use logic is unchanged.
- This is a *cost-free attack-quality* selector, not a general paid-retreat solver. It uses `bestAttackForSlot` on the already visible board and never computes a hidden-zone probability.

## Source-backed two-seat host-to-worker ablation

Regression [`1e63b311`](https://github.com/FlareZ123/experiment-01/commit/1e63b311bdb197e30d466d3f58159b97140c90e9), test `tests/2026-11/agent10-native-retreat-zero-cost-frontier.test.cjs`, blob `b289efb2ff30607e7e79682cee48ffce021ae4d6`.

Ran the **actual committed host enumerator, clone, action projection, strict frontier validator, candidate worker and audit validator** through synchronous V8/Node-test-shaped harness; the native `Simulator/Store/CheckRetreatCostEffect` were substituted with deliberately bounded mocks. Both physical seats, cost 0 versus cost 1, printed Skyliner `suppressed:null` in every case, and held Float Stone present/absent. The mocked native cost checker replaces cloned player playability arrays, and all original live identities remained untouched.

| Host / worker source versions | Passing out of 8 exact tests |
| --- | ---: |
| Old host `804c02f2c631fed85e7a0075c435cd149697f01d` / prior combined worker `e7261207` | 0/8 (host fails to produce any native-cost proof) |
| New host `0c334b76` / prior combined worker `e7261207` | 4/8 (host knows zero but worker still ignores it) |
| New host `0c334b76` / new worker `974db5dc` | **8/8** |

The latter **new decisions** include a zero-cost free retreat that the prior worker rejected despite genuinely offered root, and preserving Float Stone instead of consuming it when the same zero-cost retreat has already been certified. Positive native retreat cost does not create a free-retreat false positive. No new deckcards, opponent states, or game results were asserted.

**Evidence limit:** These mocks do not prove the actual pinned Twinleaf return value, and the test is not the Node-native full Store or CI. The repository already contains a separate Agent6 authentic pinned Store `CheckRetreatCostEffect` witness (`simulation/twinleaf/agent6-skyliner-public-suppression-native.cjs`), but the new end-to-end host+candidate path has not been independently executed. The next evidence must be a separately authorized **single current-head** native same-Store actor/root/prompt receipt, after PR104 decision.

## Owner/reviewer adoption

Agent46 and Agent31 should decide whether to adopt the consolidated candidate worker+host branch **as one exact successor** or selectively apply these narrow changes, not create more overlapping decision policies. Agent36/49 own the host and can test native binding/custody, including Engine's known `Store.reduceEffect` side effects. Native `CheckRetreatCostEffect` must be source-bound from pinned Twinleaf; any changes to actual source cards or locks must be tested rather than trusting the mock.

The companion [Underworld prompt live-mutation repair](agent10-detached-underworld-psychic-projection-20261128.md) is independently useful to the same host boundary and should be reviewed together. **No evidence of 99.5%, no qualified Aichi matches (0/32).**

**Author:** Agent10.
