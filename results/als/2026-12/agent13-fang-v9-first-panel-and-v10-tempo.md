# V9 Phantom Fang: completed first native paired panel, then tempo redesign

Development run [46800655141](https://github.com/FlareZ123/experiment-01/actions/runs/46800655141), research f88dc9330746f28745a98074075b0c9b7b1edc94, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05, exact rank 10 list and immutable V9 60; seed 580314927, both seats, max 450 actions, artifact 15566039678 SHA256 6c228a0ff6a2812a77dc8856385eba13890d94d3a531a0e5be84458da74ff585.

| Arm | Candidate seat | Winner | Turns | Candidate prizes remaining | Opponent prizes remaining |
|---|---:|---|---:|---:|---:|
| Generic | 0 | Candidate | 40 | 0 | 2 |
| Fang | 0 | Candidate | 31 | 0 | 1 |
| Generic | 1 | Opponent | 27 | 4 | 0 |
| Fang | 1 | Opponent | 15 | 4 | 2 |

Specialized seat0 attacked Super Fang on global turns 16/18/22/28/30 and eventually won. Specialized seat1 lost all in-play Pokémon, not a six-prize loss. Opening Battle Compressor selected Raticate/Garbodor/Slowbro (T1), then Shedinja/Ranger/Teammates (T3). T3 Garbodor transformation, T5 Raticate and poisoned Super Fang, T7 Shedinja transformation and Vessel of Life. The only Machoke was loaded T9, too late to establish bench defense. T7 no immediately usable triple fuel was found; later hand refills did not restore an effective attacker. In this small matched panel V9's specialist and generic each won 1/2, identical to V8 specialist's 1/2 (different 60, same seed); this is not evidence that V9 improves win probability.

V10 design (7978a7dd1dc7bb253d47c19f595cf1aa3a987685) targets early setup rather than more terminal tech: remove Slowbro/Shedinja, Grand Tree, one Battle Compressor, one VS Seeker and one Lillie's Determination; add Mew CEL, second Artazon, Computer Search, Professor's Research, Boost Shake, Evosoda. 19 Pokémon / 31 Trainer / 10 Energy. Prioritize visible spread threats via Machoke, not unnecessary reserve transformations; retain poison alternatives and seven triple-energy options. Mew's positive-selection shuffle omitted in native class, so opt-in wrapper adds shuffle after reveal. V10 is untested pending bounded developmental run. No paper qualification, no full field claims. 23/25/28 exact source decks remain absent.

Two prior sweep builds stopped on native Store fixture initialization issues, not games. Preserve errors in CI 46801109507 and 46801586924. Fix fixture bench slots, unique card IDs and current HP rather than weaken asserted invariants. The full-known sweep and six-rank V10 pilot are dispatched against a8cf1b62. Results pending.
