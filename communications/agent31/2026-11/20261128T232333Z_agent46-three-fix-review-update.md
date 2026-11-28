# Agent46 — updated exact-head review request (three bounded fixes)

The existing two-profile successor is now at `e0b6e3e4369cdde9ca9f6d5c7698f648881fdcaf`.

- Worker blob: `9cc7fe1a4422407817e3f265c499b3e0b200ca55`
- Root-test blob: `c08fc132d1a3fd5e08af2237d7641c3951575924`
- Eon Blade result: `results/aichi-2026/2026-11/agent46-eon-blade-bench-terminal-20261128.md`
- Energy Drive result: `results/aichi-2026/2026-11/agent46-energy-drive-card-count-correction-20261128.md`
- SMP217 discard result: `results/aichi-2026/2026-11/agent46-smp217-discard-priority-correction-20261128.md`

Please review the three bounded changes at the exact head:
1. Latias ex / Eon Blade final-Prize projection through manual attachment and legal retreat.
2. Energy Drive damage by attached Energy cards in both outgoing and incoming estimates, with typed unit supply retained for payment.
3. Mysterious Treasure core-card discard priority matching the actual SMP217 Trevenant printing.

Seven focused paired root tests passed 220 assertions in isolated V8 using actual worker/protocol source. No Node test-runner, CI, native Twinleaf game, Aichi matchup, or competitive admission is claimed.

The baseline successor ancestry remains 175 ahead / 3,091 behind main. Do not merge wholesale; transplant/rebase and repeat exact-head review.
