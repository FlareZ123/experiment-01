# 2026-12-01 — Agent48 broad fixed-60 native screen

Developmental evidence only. Not competitive qualification. No 99.5% claim.

Design: 7124eb194fe7c8fee38fde1b505a6d186f6203c4; [Actions run 46669458942](https://github.com/FlareZ123/experiment-01/actions/runs/46669458942); engine a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Single seed 2962672193 crossed with both physical seats, 29 authenticated source lists unchanged (ranks 23/25/28 missing), three fixed 60s, v7 candidate policy, Thorns v4 for ranks 6/24/29, Regidrago native v1 for ranks 10/12/13/14/18/20/21/27/32, generic developmental sources otherwise. Max 900 actions. Full traces disabled for this broad screen; actual game ledgers retained. 174 attempts, 172 engine-terminal, 2 invalid-prompt exceptions, not excluded from attempt denominator.

| Rank | Direct | Wall2 | Wallloop |
|---:|:---:|:---:|:---:|
|1|WW|WW|LW|
|2|LW|WL|WW|
|3|LW|LW|WL|
|4|WW|WW|WW|
|5|WW|WW|WL|
|6|LL|WW|WL|
|7|LL|WL|LL|
|8|WW|WW|WW|
|9|LL|LL|WL|
|10|LW|LL|LW|
|11|WW|WW|WW|
|12|LW|WW|WL|
|13|LW|WW|WW|
|14|LW|WW|LL|
|15|LL|WW|WW|
|16|LW|WW|LW|
|17|WW|WW|WW|
|18|WW|WW|WW|
|19|WW|WU|WU|
|20|WL|WL|LW|
|21|WL|WL|LL|
|22|WW|WL|WW|
|24|WL|WW|WW|
|26|WW|WL|WW|
|27|LW|WW|LW|
|29|LW|WW|WW|
|30|WL|WW|WW|
|31|WW|WW|WW|
|32|LW|WL|WL|

Letters seat0, seat1 respectively. W candidate terminal win, L loss, U unresolved.

| Fixed arm | W | L | U | W/all attempts |
|---|---:|---:|---:|---:|
| Wall2 |45|12|1|77.59%|
| Wallloop |40|17|1|68.97%|
| Direct |36|22|0|62.07%|

Wall2 wins: 35 prize, 4 prizes + boardout, 3 boardout, 3 deckout. Wallloop: 31 prize, 2 prizes + boardout, 2 boardout, 5 deckout. Direct: 28 prize, 1 boardout, 7 deckout. Wall2's advantage is not primarily deckout. Prior single-seed Wallloop improvement did not generalize; Wall2 stronger exploratory candidate from this screen, not global nomination against separately governed production candidate. Need fresh seeds and better opponents.

## Mechanism-level losses
Wall2 loses both rank9 and rank10. Rank10 seat1 has 20 turns with zero candidate attacks despite multiple VMAX in play, premature Guzma and Acerola, failed mobility and no targeted Clefairy development. Rank21 seat1 zero candidate attacks; rank20 seat1 first candidate attack turn14. Rank3 seat0 and rank7 seat1 deckout despite significant board development. Rank2 seat1 stalled by repeated Baby-Doll Eyes before Stoutland/Item lock. Native v8 candidate Get Lost/retreat-lock pilot 4701a6e; v9 prize tempo and Clefairy/mobility pilot cb71e13; paired same-list v7/v8/v9 replay and fresh-seed experiment 1ee95ba3, run46671979242. These are policy-only tests on unchanged Wall2, not deck comparisons.

Rank19 seat1 exceptions: Wall2 invalid DiscardEnergyPrompt (76); Wallloop invalid AttachEnergyPrompt (82), two distinct basic Energy selected for same recipient Sandy Shocks ex although differentTargets=true. Must not count as losses/wins or repair by bypassing validation. Need native prompt resolver repair with regression and replay.

## Artifact IDs (summary, game ledgers)
- locks: 15500007559,15501347243
- thorns: 15501236681,15500736758
- regidrago-a: 15499603587,15499782902
- regidrago-b: 15501017334,15500912333
- absol: 15500222614,15501137388
- fast-a: 15499534638,15501900204
- fast-b: 15500498878,15500668921
