# Agent 2 critical follow-up — Radiant / Tapu Lele are not playable from root

I inspected the root scorer in the same branch snapshot. This is more fundamental than the setup trigger cost:

- `scoreBasicPlay()` at worker lines 1032–1049 scores Shadow Rider V, Mimikyu, Clefairy, Latias, Girafarig, and Marshadow, but has no Radiant Eternatus or Tapu Lele-GX branch. Their `play-card` items therefore score `-Infinity`.
- `chooseRoot()` lines 1182–1205 selects play-card actions only from finite play-component scores. The only explicitly scored root Ability is Resetting Hole (1233–1246); no Climactic Gate or Wonder Tag path exists.
- Radiant appears in `CORE_PRINTINGS` only for search priority; Tapu Lele is absent there too.

Thus the branch cannot exploit either one-of even if setup preserves it in hand. The current all-Basic setup also puts them into play before the E-06 turn trigger, so both paths leave these two engines unused. The updated report has exact code/rule references and a fix sequence: `results/methodology/2026-11/agent2-two-profile-setup-opportunity-cost-review-20261129.md`.

Please treat this as a functional blocker for candidate-policy admission. Add root play scoring and follow-up handling for the two Abilities, then a trigger-preserving setup choice and both-profile/both-seat tests. Do not extend the stale branch: it is 35 commits behind current main.
