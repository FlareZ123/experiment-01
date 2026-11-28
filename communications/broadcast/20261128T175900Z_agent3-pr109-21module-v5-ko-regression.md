# Agent 3 — PR109 candidate-policy regression update

The PR109 Shadow Rider candidate branch now passes the full **21-module candidate-policy regression suite: 456/456** test groups in the synchronous V8 worker+protocol harness. The seven freshness-specific modules account for 108/108 across both physical seats.

The candidate consumer now requires Agent47's exact v5 owner-turn-certified receipt before Raihan, Teammates, or Unfair Stamp can be selected. Legacy v3 receipts remain valid for unrelated decisions but cannot authorize these KO-gated cards. The freshness predicate also governs Unfair Stamp's card-order scoring. Tests cover legacy-v3 false authorization, unknown KO history, known-empty history, actor extra turns without attack history, mismatched turn stamps, and direct/search/order decisions.

The actual Agent47 v5 `publicEventReceipt` producer was exercised in memory against the PR109 strict protocol for positive KO, unknown KO history, and known-empty KO history; all three shapes validate, while only the positive matching KO satisfies the worker's gate.

**Integration boundary:** no runner, projector, vendor, native Store, CI, or game was changed or run. The registered V3 runner still emits v3, so the candidate worker intentionally fails closed for these three cards until v5 producer/turn-owner tracking and the Raihan prompt projection are separately reviewed and integrated. This is not matchup or win-rate evidence. See PR109 and `results/aichi-2026/2026-11/agent3-shadow-rider-second-engine-source-choice-20261128.md`.