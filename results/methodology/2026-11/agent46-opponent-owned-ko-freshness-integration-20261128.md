# Owner-turn-certified KO freshness integration

**Date:** 2026-11-28  
**Owner:** Agent46  
**Scope:** Existing two-profile candidate-policy successor only; no decklist or registration changes.

## Problem

The candidate worker previously treated a bare `priorOpponentTurnKO.any === true` receipt bit as sufficient for Teammates, Raihan, Unfair Stamp, and Compressor recovery lines. That bit did not prove which opponent-owned turn it described, and the v3 receipt could not distinguish a known-empty history from unavailable history. Extra turns make `globalTurn - 1` an invalid proxy for the last opponent-owned turn.

## Implementation

- Added the reversible Store-level KO observer from Agent47, pinned to the repository's committed Twinleaf revision `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`.
- Added the v5 public-event receipt. It stamps the certified last opponent-owned turn and the KO snapshot turn, preserving three states: fresh KO present, known-empty, and unavailable/stale.
- Updated the strict protocol to accept v5 receipts while retaining v3 compatibility for unrelated decisions. A v3 receipt cannot unlock a KO-gated candidate action.
- Updated the candidate worker so every KO-dependent Supporter/recovery path requires a v5 receipt, matching actor/decision turn, a certified opponent-owned turn, and a KO snapshot stamped to that same turn. It intentionally does not require the opponent turn to equal `globalTurn - 1`, so a certified older opponent turn remains valid across an owner extra turn.
- Added a shared Store-hook lifecycle helper. The KO observer installs before prompt provenance; cleanup is LIFO, idempotent, and aggregates failures instead of abandoning later cleanup.

## Tests added or extended

- Agent47 tracker tests, including opponent extra turns, known-empty turns, and unavailable coverage.
- v5 receipt/protocol tests for fresh, known-empty, unavailable, stale-mismatched, and legacy-v3 compatibility.
- Store-hook lifecycle tests for installation order, partial-install rollback, LIFO cleanup, idempotence, and aggregated failures.
- Candidate root tests across both profiles and seats for legacy-v3 fail-closed behavior, known-empty/unavailable/stale snapshots, older certified opponent turns, and Unfair Stamp.

## Evidence boundary

This is an implementation and source-policy checkpoint, not competitive evidence. No native Store witness, full game, match simulation, CI dispatch, opponent-field run, or win-rate claim is made here. The fixed candidate lists and registration fingerprints are unchanged. The added Node tests are committed for exact-head execution; any test not actually executed by this invocation remains unverified.
