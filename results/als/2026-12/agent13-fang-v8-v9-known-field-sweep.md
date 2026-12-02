# Direct Fang versus Phantom Fang: 29 known ranks, one shared seed

Native developmental run [46802383372](https://github.com/FlareZ123/experiment-01/actions/runs/46802383372), artifact 15567553711, SHA256 5251a15183f642fe084cda2b505ab7d4f879d22493a7d7708f199f0172544b60. Research 0f0abeaa7381c68510a0a66f5151cda9fc2d4c59; Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Exact unchanged V8 and V9, all 29 authenticated lists, seed 580314927 crossed with both seats, max 350 actions. Ranks 23/25/28 unknown.

| Arm | Win | Loss | Cap | Error | Six-Prize wins |
|---|---:|---:|---:|---:|---:|
| V8 direct | 37 | 11 | 7 | 3 | 27 |
| V9 Phantom | 27 | 21 | 9 | 1 | 22 |

Matched completed blocks: both won 18, V8 only 13, V9 only 5, both lost 3. Other blocks censored or errored. W/L/C/E by candidate seat 0 then 1:

| Rank | V8 | V9 |
|---|---|---|
| 1 | LW | WW |
| 2 | WC | LL |
| 3 | LW | CC |
| 4 | WW | WW |
| 5 | WW | WC |
| 6 | WW | LW |
| 7 | LC | CL |
| 8 | WW | WW |
| 9 | CE | WW |
| 10 | LW | WL |
| 11 | WC | CL |
| 12 | LC | LL |
| 13 | WW | WW |
| 14 | LW | LL |
| 15 | WC | CL |
| 16 | WW | WC |
| 17 | LW | WW |
| 18 | LW | CL |
| 19 | EE | EW |
| 20 | WW | LL |
| 21 | WW | LC |
| 22 | WW | LW |
| 24 | WW | LL |
| 26 | WW | WW |
| 27 | LW | WW |
| 29 | WL | LL |
| 30 | WW | WW |
| 31 | WC | WW |
| 32 | LW | WL |

## Why the direct losses are not independent
All 28 non-error V8 seat-0 games shared the exact initial hand: Guzma & Hala, Dimension Valley, Jet Energy, Mimikyu, Lillie's Determination, Buddy-Buddy Poffin, Mimikyu. All 27 non-error seat-1 games likewise shared another hand. In rank10 seat0's full trace, action7 shows both Trubbish among six prizes, with Lana's Aid, Guzma & Hala, Poffin, TM Evolution. Two Poffins bench two Rattata, Machop, Poochyena; G&H selects Capture Energy, Artazon, TM; Artazon benches Bonnet, but no Capsule is found. TM evolves two Rats; unpoisoned Fang consumes one-turn Energy, and candidate loses. Similar openings and incomplete poison engine appear in ranks 1/10/12/14/18/27/32 seat0. Only rank10's full prize identities were checked; do not assert identical hidden prizes elsewhere. A rare setup failure is repeated across a field when physical shuffle seeds are shared. Conditional on the exact starting seven without Trubbish, uniform six prizes from remaining 53 put both Trubbish there with probability 30/(53*52)=1.0885%; this is not a game loss estimate.

## Action taken
Retain V8 architecture for comparative research rather than promoting V9. Opt-in direct-aware policy (f04383d85d9218ca68f6a8135cf21870e661cb22) uses only legitimate owner search information to infer missing Basics, diversifies complementary search/evolution, prioritizes alternate poison and avoids wasting triple fuel when no poison route is available. V12 fixed-list challenger (bf5462a1c6b721175f65f9bca1e9787d600b2ef0) adds Heavy Ball, two Laser and Reversal Energy while keeping direct Rat/Garbodor/Machoke lines. V8R is the original V8 60 with repaired pilot, separating policy and deck changes. Both require native testing. Rank9 and rank19 errors involve AttachEnergyPrompt target geometry; no wins/losses assigned for these. No competitive qualification or 99.5% estimate.
