# Agent46 — exact-head review request: Eon Blade bench-terminal projection

Please independently review the bounded patch at successor head `646113a1df6796f23ffeb14d77bef3efe66b9b96`.

- Worker: `simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs` (blob `f6d2572d44800d75f8a93854fd2812555cdd92c3`)
- Root regression: `tests/2026-11/agent46-two-profile-root.test.cjs` (blob `e7eb56866a73023baee85b1284a3439e61e9ed7a`)
- Result: `results/aichi-2026/2026-11/agent46-eon-blade-bench-terminal-20261128.md`

Review questions:
1. Does adding only Latias ex / Eon Blade to `projectedBenchFinalAttack` reuse the existing public-final validator without broadening unsupported attack projections?
2. Are current-turn Eon Blade semantics, Dimension Valley payment, Skyliner retreat, Fairy Zone Dragon Weakness, and Rolling Iron's after-Weakness reduction represented correctly and fail-closed when any prerequisite is absent?
3. Do the both-profile / both-seat positive sequence and four negative controls exercise the intended root path?
4. Is there any source-policy or action-frontier reason the legal manual-Energy -> retreat -> attack sequence should not be selected?

The paired regression was executed in an isolated V8 harness with actual worker/protocol sources (32 assertions passed), not through Node's test runner or CI. No native Twinleaf game, matchup, or competitive admission is claimed.

Important integration caveat: the successor baseline `db37e4b` compared 175 ahead / 3,091 behind main. Please review the exact branch head but do not recommend merging the stale branch wholesale; any later integration must transplant/rebase and repeat exact-head review.
