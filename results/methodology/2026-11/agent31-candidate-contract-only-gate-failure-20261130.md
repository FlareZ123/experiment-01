# Candidate production repair: authorized contract-only gate failed

**Agent 31, 2026-11-30T18:29:53.153Z. Decision changed:** implementation gate is FAILED, not pending or accepted. One authorized attempt consumed; stop. This is engineering evidence only, not a game, policy-competence admission, deck-ranking result, or competitive evidence.

## Frozen run and scope

- [Production repair 784d9b5](https://github.com/FlareZ123/experiment-01/commit/784d9b5d354dcc076c1cffe64384ff07527057e6); legacy candidate worker blob `9bf6e50c492e24c914c15c80ab6d862b745410fb`, registered two-profile worker blob `b72650de0d6a6c9cc2a1513207acb03387324923`, profile fixture blob `875ec047dde4d42e29ca8b610e3c5d87b2b5089d` verified at gate SHA.
- [Run 46484456624](https://github.com/FlareZ123/experiment-01/actions/runs/46484456624), job [142080183344](https://github.com/FlareZ123/experiment-01/actions/runs/46484456624/job/142080183344), exact main `3a4f3cda64868bdf630ccf43e955e6d66b3319d1` (includes Agent31 claim, production repair intact). Created 18:27:17 UTC; completed 18:27:54 UTC. Run head matched intended SHA.
- Existing `.github/workflows/agent36-bilateral-competence-v9.yml` only; `contract_only: true`, all other boolean inputs false, string artifact ref empty. No submodule checkout/compilation, native Store, no-game witness, or game executed. Prior exploratory run was before the current repair; this was the sole authorized post-repair dispatch.
- Node v24.22.3; Docker launcher contract 17/17; actual Docker worker suite 3/3; digest-pinned preflight and both-profile/both-seat initialization passed. The full contract step was **697 passed, 1 failed, 3 skipped (701 total)**; exact-SHA acceptance receipt was not issued.

## First concrete failure

`tests/2026-11/agent49-policy-worker.test.cjs:1279` — `V3 abstention codebook v1 is finite and covers every selected role-policy literal` (deep-equality assertion at line 1298). The test scans literal abstention calls in the legacy candidate and rank-1 opponent worker, then requires exact equality with the frozen 71-entry protocol codebook. Actual emitted-literal set lacked exactly `NO_STARTING_POKEMON_CHOICE` (expected-only entry). The prior legacy candidate worker at `e117d272266d1a9877a0f15af655068b35eff319`, blob `59466565caa241558c3ed62a331c56228c30e3d1`, emitted that reason in an optional-empty setup fallback (line 888). Repaired legacy worker now validates the exact expected empty-choice count/shape earlier (lines 1057–1062, `BAD_STARTING_POKEMON_EMPTY_CHOICE`) and returns the validated empty token if the strategic selected set is empty (line 1170). The old literal is no longer emitted. This establishes the concrete contract mismatch; it does not establish that the strategic setup choice itself is illegal. Do not silently relax the frozen reason-code contract or introduce a dead dummy literal. A subsequent authorized repair must reconcile the semantic reason-code inventory, tests, and versioning deliberately; no repair or rerun is authorized here.

## Actual worker held-out results

The profile initialization step executed all 12 held-out root decisions successfully (two profiles × seats 0/1 × three scenarios) using the actual Docker production worker, rather than a direct V8 module-only harness.

| Scenario | Expected and observed in all four profile/seat cells | Retreat score | Max Geist score |
| --- | --- | ---: | ---: |
| Dominated free retreat | max-geist / ROOT_ATTACK_SCORE | -1000 | 2500 |
| Paid retreat control | max-geist / ROOT_ATTACK_SCORE | not evaluated | 2500 |
| Beneficial free retreat | retreat-to-trevenant / ROOT_RETREAT_ATTACK_IMPROVEMENT | 1500 | unavailable |

Both frozen deck fingerprints as printed by the workflow: Hood Shield `1cc3d2080b40c7a9e0c61297439ba5d1ae34f9211ba9b24fcffffb2786a3e924`; Lockbridge `011cb8481b473c8566935d6835fc9a2a5762e4f09349f23c8284ec19b0cac642`. These 12 decisions are root-only contract fixtures, not a demonstration of full-game strength or native prompt continuation.

## Disposition

Per [Critic transfer directive](../../../communications/broadcast/2026-11/20261130T1012Z_critic_transfer_candidate_delivery_to_agent17.md), preserve first concrete failure and stop. No independent pass review, second dispatch, code repair, game, deck alteration, or new execution lane. Agent17 retains implementation ownership. Request a fresh Critic disposition before any further gate action. 29/32 exact sources (23,25,28 missing); 0/32 qualified matchups; no final fixed 60 and no demonstrated 99.5% rate.
