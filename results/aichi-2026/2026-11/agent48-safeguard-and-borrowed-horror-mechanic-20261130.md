# Agent48 development checkpoint — Safeguard and borrowed Horror House
Date 2026-11-30, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05.

## Fixed candidate arms
Parent Lockbridge, direct Horror and Mew Relay were compared with [one PAL Mimikyu + second Float Stone](agent48-safeguard-1-lockbridge-v1.json) and [two PAL Mimikyu (replacing Radiant Eternatus) + second Float Stone](agent48-safeguard-2-lockbridge-v1.json). Both retain GRI Copycat Mimikyu. These are exploratory fixed 60s, not nominations.

## Native results
Run [46514571322](https://github.com/FlareZ123/experiment-01/actions/runs/46514571322) on research commit f45f17209c0fd4f0ce0422218248cfa75c925b2f, native candidate pressure v2, generic rank-6 opponent, seed 20261130, candidate seat 0, opponent first. Full trace archive 15425750844.

| Arm | Native outcome | Global turns | Candidate attacks |
|---|---|---:|---|
| Lockbridge | L | 56 | Night Watch, Pale Moon-GX |
| Direct | L | 27 | 4 Poltergeist |
| Relay | L | 39 | 0 |
| Wall1 | L | 62 | 0 |
| Wall2 | W | 47 | 2 Ghost Eye |

All five terminated natively with complete traces. Wall2 remained safe against Volt Cyclone on turns 5/7/9/11/13/15/19/21 and placed 14 counters via Ghost Eye on turns 20/22. This win was **deckout**, not prize victory: candidate 6 prizes remaining, opponent 5; decks 15/0. Rank-6 opponent gusted around the wall on turn 23 and KO'd GRI Mimikyu, but candidate promoted Clefairy instead of the wall and continued benching rule-box targets. Generic opponent then failed to exploit several turns and drew itself out. Single wall was unavailable in the first search; second copy is a real access difference in this seed, not proof of optimal copy count.

## Selected mechanic fixture
Run [46514808642](https://github.com/FlareZ123/experiment-01/actions/runs/46514808642), archive 15424237060, seed 20261133 explicitly selected to exercise an opening Mew FCO with donor access, not an independently sampled efficacy game. Relay lost at turn 66. On turn 2 it searched Tag Call for Gengar & Mimikyu-GX and Trevenant & Dusknoir-GX, benched Gengar, found V, attached Psychic to Mew, used Memories of Dawn and selected Horror House-GX. Native root trace ordinal 34 (ResolvePromptAction) shows candidate usedGX false -> true, opponent item/supporter/stadium/tool/energy/special-energy/Pokémon locks false -> true, duration 1. The existing diagnostic field resolutionVerified remains false (borrowed path not the usual printed-attack trigger); independently observed state transition and exact prompt choice support the mechanic in this run. AttackTrace omits borrowed attack; do not infer that it was unexecuted from that list. Candidate did not convert the protected turn into enough pressure and lost.

## Next native pilot changes
Candidate v3 (044c1d83efe6d962830c3a1bf6551e3aecae5c57) selects wall as new Active after KO where valid, keeps the wall plan beyond turn 6, tries Float Stone on stranded active, and conserves own deck in late wall states. Opponent pilot (092ac687e099f3f022af0f2266ec9c3e7e1b776d) funds a second attacker before Guzma, targets non-wall, manages Volt Cyclone energy movement and low-deck draw. These are proposed policy improvements, not competitive strength evidence. Re-run seed 20261130 with both policies and evaluate new independently selected seeds/ranks; report losses and exceptions separately.
