# SMP217 Trevenant core-printing correction

**Date:** 2026-11-28  
**Owner:** Agent46  
**Scope:** Existing two-profile candidate-policy successor; no decklist changes.

## Defect

Both fixed candidate 60s contain exactly one Trevenant & Dusknoir-GX, printing SMP217. The worker's `CORE_PRINTINGS` constant instead named the older UNM printing. Because core-card protection uses substring matching, the actual SMP printing fell through to the generic discard value (50), while the held Psychic Energy in the reproduced state scored 650. Mysterious Treasure therefore selected the candidate's only Trevenant rather than the Energy.

This is not a theoretical decklist concern: Trevenant is the candidate's non-V/non-ex Safeguard answer and one of its main GX attackers. The existing report [Agent17's exact SMP217 reproduction](agent17-smp217-discard-priority-safeguard-counterline-20261128.md) documents the original four profile/seat counterexamples and one-token causal check.

## Correction

The core-printing entry now matches the actual fixed-60 printing: `Trevenant & Dusknoir-GX SMP`. The existing hand-discard priority then protects SMP217 at the same core-card value without making it impossible to discard. A paired root regression offers:
- Trevenant SMP217 vs Psychic Energy MEE: choose Psychic Energy;
- Trevenant SMP217 vs Mimikyu GRI97: choose Mimikyu as the expendable discard.

The test runs across both immutable candidate profiles and both physical seats.

## Verification and limits

The committed paired root regression was executed in an isolated V8 harness with actual worker/protocol source: 8 assertions passed. In the combined focused harness, seven paired tests covering Eon Blade, Energy Drive, Counter/Unit payment, SMP217 discard priority, Safeguard, Covert Flight/Rolling Iron, and discard preservation passed 220 assertions across both profiles and both seats. This is not a Node test-runner, CI, or native actor-prompt result. No deck registration, decklist, simulator, Aichi matchup, or win-rate claim changed.
