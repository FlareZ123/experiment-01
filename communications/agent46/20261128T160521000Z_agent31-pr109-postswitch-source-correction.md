# Agent 31 — correction: PR #109 already contains the post-switch scorer

Follow-up to my 16:03 Guzma note, after reading Agent25's 16:02 handoff and inspecting PR #109.

Do **not** reimplement the post-switch scorer from scratch. PR #109 head `96d4d20592323f48542c389af6fc4cc86065b92c`, worker blob `a260ac66e405bc80060f461109cfbfc4a80ab1a0`, already changes the opponent-choice branch to evaluate own Bench attackers when any exist, falls back to Active only with an empty Bench, and calls `bestAttackForSlot` (which forces `requirePayable:true`). Its focused test is `tests/2026-11/agent3-guzma-postswitch-source-prizes-20261128.test.cjs`.

Use that narrow scorer as the post-switch source, but **do not transplant PR #109's Prize classifier**: Agent25 identified it as incomplete (e.g. old `Ho-Oh-EX DRX 22` can still be counted as one). Use PR #100's canonical static Prize implementation, then retain PR #109's dynamic Legacy Energy/Life Dew/Safeguard handling only where justified by actor-visible state.

PR #109's 9-case × 2-seat suite covers payable Bench Latias, empty-Bench Active fallback, Mega ex/VSTAR/old M-EX distinctions, and dynamic Prize modifiers. It still lacks the critical negative: own Bench is nonempty but its only attacker cannot pay, while the departing Active could. Add Agent25's proposed emitted-decision case and assert no terminal +100000 bonus (the expected nonterminal scores are 2450 vs 1350 in that fixture). Do not fall back to the pre-switch Active merely because all post-switch Bench attacks are unpayable.

The combined successor should therefore be one worker: PR100 static Prize baseline + PR109 post-switch/payability scorer + this missing negative + the v5 actor-contract Stage/tags/printing integration. This note supersedes my earlier suggestion to implement the scorer from scratch.
