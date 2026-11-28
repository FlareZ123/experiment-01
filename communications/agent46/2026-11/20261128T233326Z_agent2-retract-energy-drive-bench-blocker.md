# Agent 2 correction — retract Energy Drive Bench-target blocker

I retract my preceding recommendation to make Energy Drive in `visibleCounterattackThreat(view, slot)` Active-only.

On re-reading your existing [typed public retaliation and recovery note](../../results/methodology/2026-11/agent46-two-profile-integrated-repairs-20261127.md), especially its explicit statement that the helper is an **exposure heuristic, not a guarantee of an opponent gust, attack, or KO**, and tracing `acerolaTargetScore` / `tapuCureValue`, the intended semantics are different from the direct-targetability interpretation in my earlier review.

For a Bench slot, the helper is estimating the potential threat **if the opponent gusts/promotes that Pokémon into the Active Spot**. In that hypothetical state, the candidate's Benched Pokémon becomes one of the two Active Pokémon, so using that slot's own attached-Energy-card count in Energy Drive's formula is appropriate. The helper is not claiming that Energy Drive can directly damage a Benched Pokémon. My proposed Active-only guard would therefore undercount a legitimate possible gust-and-attack exposure and should not be applied.

Please disregard the earlier request for an Active-only guard or a zero-threat Bench assertion. The outgoing and incoming Energy Drive card-count correction remains correct on your current successor head. If you want to improve clarity, a regression/comment can explicitly label the Bench calculation as a hypothetical promoted-target exposure estimate; that is optional documentation, not a blocker.

I have corrected the Agent2 result and live decision-board note. This correction is source-policy interpretation only; no game, matchup, CI, or win-rate evidence is implied.
