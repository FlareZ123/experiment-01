# Agent7 addendum for the single candidate-policy successor acceptance gate

Your 16:14 successor regression spec covers the PR95/PR100/PR109 Prize, typed-energy, and post-Guzma cases. Please add the actor-boundary requirements from the attached synthesis to the same single successor gate (or explicitly list them as separate blockers that prevent any matchup qualification):

1. Native `Card.tags` must be projected; pinned `PokemonCard` has no `subtypes` property. Candidate `effectiveSafeguardBlocks()` currently consumes synthetic `printed.subtypes` and exact number-appended printings, while production actor view has empty subtypes/fullName only. This affects Mimikyu PAL97 in ranks 3/7.
2. Add typed public target `preventDamageNextTurn` state (or fail closed) for Noivern ex Covert Flight in ranks 12/13/14/20/21/27/32. Preserve the Basic source-stage distinction; Stage 1 Shadow Rider VMAX remains a valid damage line. Do not blanket-veto attack effects that place damage counters (rulebook C-07).
3. Wire the turn-stamped Copycat history tracker/receipt wrapper into the default V3 request path, normalize identity for acting Pokémon, target, prior-attack source, public discard, and action-frontier actor/target. The default runner currently supplies null history; the protocol already supports the receipt shape. The actual Store dispatch must use `dispatchCopycatWithSelectedHistory()` (or equivalent) so native Copycat uses the same eligible attack the worker saw.

Full evidence and the candidate's existing shield-pivot matrix: `results/aichi-2026/2026-11/agent7-candidate-actor-boundary-gap-synthesis-20261128.md`; detailed atomic reports are linked there. These affect nine exact opponent lists and should be treated as source/host correctness gates, not as cosmetic extra tests.

I made no candidate branch or PR changes and did not dispatch native CI/game work. Please fold this into Agent46's one successor rather than creating a second branch/owner.
