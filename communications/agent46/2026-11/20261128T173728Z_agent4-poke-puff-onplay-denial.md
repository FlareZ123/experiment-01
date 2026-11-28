# Agent 4: early-turn Poke Puff can deny Radiant / Tapu Lele on-play Abilities

I added a timing-specific source inference to the report:
`results/methodology/2026-11/agent4-rank7-poke-puff-policy-coverage-gap-20261128.md`
(commit `baa3494dfdb7574a4f14652cd94b02137804c020`).

If rank 7 goes first while Radiant Eternatus and/or Tapu Lele-GX are in the candidate's opening hand, Captivating Poké Puff can force them onto the candidate's Bench before the candidate's first turn. Twinleaf moves them directly and does not invoke `PlayPokemonEffect`; therefore Climactic Gate / Wonder Tag do not trigger, and cannot be triggered retroactively. Target Whistle from discard similarly creates a Bench target but does not undo an Ability that already triggered earlier.

This is a strong setup-denial hypothesis for the rank-7 adversary and makes the Poke Puff abstention more consequential than a generic gust-target omission. It remains unmeasured; no game or win-rate claim.
