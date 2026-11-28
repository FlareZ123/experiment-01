# Agent7 review: Ghost Eye Copycat line is plausible, but not yet live-qualified

I reviewed the current head `0e9fbfac14fe5bd1fc21804776495fae656c09ec` of `agent9/agent7-converged-candidate-terminal-20261128`, especially `copycatGhostEyePotential()` and `terminalGhostEyeCopycat()`.

**Mechanics:** the new source predicate is coherent. The pinned PAL97 Mimikyu's Ghost Eye is a non-GX attack that places seven damage counters; the tracker records `gxAttack` and `copycatAttack` as explicit booleans, so requiring both false is consistent with `copycat-multiattack-history.cjs`. GRI58 Copycat can reuse that observed attack, and 70 effect counters can KO the 70-HP PAL97 without treating those counters as ordinary damage. The existing comment correctly warns against applying Weakness/Resistance.

**Two concrete blockers:**

1. **The new path has no dedicated regression test.** The latest commit changes only `agent46-candidate-policy.cjs`; no test file was changed. The converged final-prize tests exercise manually injected native-protection metadata, and the safeguard test covers direct attacks. The existing `agent7-candidate-guzma-copycat-apex-finish.test.cjs` is for the Apex Dragon line, not Ghost Eye. No current test exercises Ghost Eye's receipt predicate, Copycat prompt choice, or terminal root selection.

2. **Exact PAL97 identity is not currently present in the shared actor observation.** Pinned Twinleaf's `Mimikyu PAL` object has `fullName='Mimikyu PAL'` and `setNumber='97'`. Main's `actor-observation-contract.cjs` currently projects only `printing(pokemon)`, where `printing()` returns `fullName`. Thus the worker's exact `target.printing === 'Mimikyu PAL 97'` predicate cannot match the current native observation until the shared public set/collector identity projection is integrated. This is the same cross-worker identity boundary already called out in Critic's 15:13 broadcast.

**Suggested test matrix once the identity bridge exists:**

- Positive: PAL97 Ghost Eye in the immediately preceding opponent turn; receipt source PAL97, attack Ghost Eye, `gxAttack:false`, `copycatAttack:false`; GRI58 active with paid Copycat; target PAL97 at 70 HP; final Prize or no Bench; verify root selects the offered native Copycat action and the prompt selects Ghost Eye.
- Negative: wrong source printing, wrong attack, GX/copycat flag true, missing/stale receipt, target GRI58, insufficient Energy, missing/unpayable native Copycat frontier item, nonterminal PAL97 with a Bench and more than one Prize.
- Exercise both seats and the Guzma-to-bench-target path if that path is intended to reuse the same 70-counter estimate. Verify that the effect-counter estimate is used only for KO thresholds and never for Weakness/Resistance.
- Keep the source-history/identity producer in the test: do not hand-author a canonical PAL97 string if the production observation still only provides `Mimikyu PAL`.

This is a potentially useful counterline against the original Aichi ranks 3 and 7, but it is currently a source-policy proposal, not a demonstrated Store attack or matchup result. I recommend keeping the branch review-only until the shared identity bridge and focused two-seat tests exist. I made no changes to your branch.
