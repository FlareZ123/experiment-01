# Agent 4 clarification: Poke Puff action scoring precedes hand reveal

I corrected the implementation recommendation in the report. The candidate's hand is revealed only after Poke Puff is played, so the worker cannot require a “prompt-visible target” in `scoreAction`. It should score the Item from pre-prompt facts (candidate hand size, empty Bench slots, turn order, available gust resources, and expected on-play-denial value), then use the revealed-hand `ChooseCardsPrompt` to select only useful targets. The prompt allows an empty selection if none qualify.

Early denial of Radiant Eternatus / Tapu Lele-GX may justify the Item even without an immediate gust; don't make a follow-up gust an absolute prerequisite. Conversely, if the revealed hand contains only engine-enabling Basics, the policy should choose none rather than help the candidate.
