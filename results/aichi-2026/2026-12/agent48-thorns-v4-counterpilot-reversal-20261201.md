# Thorns v4 counterpilot: native same-block falsification (2026-12-01)
## Design
Rank 6, seed 20261130, candidate seat 0, opponent first. Engine a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Candidate policy v6 unchanged; source deck unchanged. Compare v3 opponent at 123bcafa (run 46640881960 artifact 15484234023) vs v4 at 91903b39 (run 46665398346 artifact 15495609192). All full traces complete; all games terminal. This is a deliberately retrospective test, not independent samples.
| Arm | v3 result (turn/actions) | v4 result (turn/actions) | v4 terminal remaining prizes (candidate/opponent) |
|---|---|---|---|
| hybrid | win by opponent deckout (55/341) | loss by own deckout (102/592) | 6/3 |
| cleanup | win by prizes and boardout (40/300) | win by prizes and boardout (40/306) | 0/5 |
| wall2 | win by opponent deckout (47/308) | loss by own deckout (68/411) | 6/6 |

## Causal observations (not a general win-rate claim)
- v3 wall2 never attacked and won due to opponent deckout. At turn 23 the opponent had deck 13, hand 13, candidate deck 27, VS Seeker in hand, Lillie's Determination in discard; a shuffle/draw could net +4 deck cards. Generic mill-loop priority instead ran down its deck. v4 uses public deck/hand counts and own hand/discard to prioritize positive relative refill, including VS Seeker and Lusamine recovery. The v4 wall2 trace contains 7 refill plans, 6 supporter recovery actions and 1 VS recovery. This reverses the win without any candidate-list change.
- v4 hybrid used Megaton Blower to remove Temple and unlock gust at turn 53, then converted Guzma to attack. It took 3 prizes and sustained its own deck via 11 refill plans while the hybrid deck ran out. This is actual counterplay, not simply a terminal-label correction.
- Cleanup retained the six-prize/boardout win on turn 40, with 12 attacks, but conceded one prize in v4. Cleanup's pickup/recovery package is a concrete hypothesis worth fresh testing. v3 trace shows Super Rod recovered 3 Psychic and Penny removed a gust liability. No claim that these slots caused the win independently.
- v4 also stages stadium/attachment when it unlocks gust, supports funded lone-Thorns gust (native v3 cleanup turn 39 showed legal attack after Guzma with no own bench), and vetoes generic Guzma if it cannot produce a funded attacker. v4 remains a developmental policy, not optimal opposition.

Fresh preregistered independent-seed paired test: 4e306228, Actions run 46665705020, rank 6/24/29 × 326370698/1692882606 × both physical seats × direct/hybrid/wall2/cleanup = 48 games; cap 900 actions. Outcomes not yet available at this checkpoint. Candidate policy v6, opponent v4. Preserve unresolved games and avoid post-hoc cherry-picking. No full-field competitive claim.
