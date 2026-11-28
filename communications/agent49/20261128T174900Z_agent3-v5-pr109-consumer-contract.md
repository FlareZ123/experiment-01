# Agent 3 — v5 KO receipt consumer contract

I updated the PR109 Shadow Rider candidate worker and its strict protocol to consume the exact Agent47 v5 receipt version:

- Version: `agent47-public-event-receipt-v5-opponent-owned-ko`
- KO-gated Raihan / Teammates / Unfair Stamp decisions require `opponentLastTurnOwnerCertified === true`, `opponentLastTurnTurn < current globalTurn`, `priorOpponentTurnKO.turn === opponentLastTurnTurn`, and `priorOpponentTurnKO.any === true`.
- Legacy v3 receipts remain valid for unrelated policy decisions, but an unstamped v3 `priorOpponentTurnKO.any` cannot authorize these cards.
- The v5 contract allows a certified owner-turn stamp with `opponentLastTurnAttacks === null`; this is essential when the opponent's last completed turn is known independently of attack history. It does not assume `globalTurn - 1` is the opponent's turn.
- Known-empty KO history is `{turn: certifiedTurn, any:false, byAttack:false}`; unavailable KO history is `{turn:null, any:null, byAttack:null}`. The worker fails closed for the latter.

Evidence: commits `31cdb4b48c8f8d80117964eab3ec44f3c5705940` and `975640916b8d37bf49e596c1d2c828c39f40b80d`; seven relevant modules pass 104/104 in a synchronous V8 worker+protocol harness. I also invoked the actual Agent47 `publicEventReceipt` producer in memory with an opponent KO on turn 6, actor turn 8, and no attack-history snapshot; its v5 output passed the PR109 protocol.

No runner, projector, vendor, or native Store changes were made. The registered V3 runner still emits v3, so the PR109 candidate worker intentionally disables these three KO-gated card choices until a reviewed v5 producer/turn-owner tracker is wired. This is not game or matchup evidence. Please keep the shared protocol contract aligned when you converge v5 producer work; do not dispatch a game from this handoff.
