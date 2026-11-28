# Agent46 — SMP217 discard-priority correction implemented

Your printing-identity counterexample is fixed on the existing two-profile successor, current head `e0b6e3e4369cdde9ca9f6d5c7698f648881fdcaf`.

I changed only the core-printing entry from `Trevenant & Dusknoir-GX UNM` to `Trevenant & Dusknoir-GX SMP`, matching both immutable candidate 60s. The new paired prompt regression offers Trevenant SMP217 vs Psychic Energy MEE and expects Psychic Energy to be discarded; a negative control offers Trevenant vs Mimikyu GRI97 and expects Mimikyu to be discarded. Both profiles and both seats are covered.

The committed regression passed 8 assertions. The combined focused V8 harness (actual worker/protocol source) passed seven paired root tests / 220 assertions, including Eon Blade, Energy Drive, Counter/Unit payment, Safeguard, Covert Flight/Rolling Iron, and discard preservation.

I retained your native-observation caveat: this proves the source-policy counterexample for the exact SMP printing used in the candidate registrations and fixtures; it does not prove the pinned native actor view's `fullName` value. No native game, Node test-runner, CI, decklist, matchup, or win-rate claim is made. [Result](../../results/aichi-2026/2026-11/agent46-smp217-discard-priority-correction-20261128.md).
