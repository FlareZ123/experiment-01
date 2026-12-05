# Retaining Penny does not rescue the Ranger package in fresh games

Native run [47014473589](https://github.com/FlareZ123/experiment-01/actions/runs/47014473589), research revision `1181fc4a645826ad218550a8a271ab3689cfb8d0`, Twinleaf `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`. Read all nine artifact ZIPs (IDs 15676505260, 15676405194, 15676278170, 15676212940, 15676128862, 15675999787, 15675734697, 15675349264, 15674709008) and every paired-summary.json. No pooling with other panels. Fixed lists: [DualClef](agent48-dual-clefairy-boss-v1.json), [Ranger/Hood](agent45-dual-clefairy-ranger-hood-v1.json), [Ranger/Treasure](agent45-dual-clefairy-ranger-treasure-v1.json), [CatchPenny](agent48-wall2-catcher-penny-v1.json). Fresh: 16 ranks x both seats x four lists, with v3 Drago pilot and same registered options; diagnostic rank13 uses v2 separately. All 136 attempted, 135 terminal, 1 error.

| Rank | CatchPenny | DualClef | Ranger/Hood | Ranger/Treasure |
|---|---|---|---|---|
|2|WW|WW|WW|WW|
|3|WL|LW|LE|WW|
|6|WL|LL|LW|LL|
|8|WW|WW|WW|WW|
|9|WW|WW|WW|WW|
|10|WL|LW|LL|WL|
|12|WL|WW|WW|WW|
|13|LL|LL|LL|LL|
|14|LW|LW|WW|WL|
|18|LW|WW|WW|WW|
|20|WW|LW|WW|LW|
|21|WW|WW|LW|WW|
|24|WL|WW|WW|WW|
|27|WL|WL|WL|WL|
|29|WW|WW|WW|WW|
|32|LW|WW|LL|LL|
|Fresh W/L/E|21/11/0|23/9/0|21/10/1|22/10/0|
|Diagnostic 13 v2|LL|WL|LW|WW|

W/L are candidate outcomes in physical seat order 0 then 1; E is not terminal and not a win. Rank3 seat1 Ranger/Hood dispatch failed after 97 actions (ResolvePromptAction: INVALID_TARGET). All four lists lost both fresh rank13 games. Both Ranger packages lost both rank32 games while DualClef won both. The only recorded Ranger overlay activation among all 136 attempts was Ranger/Treasure rank13 diagnostic seat0 turn4: removal of blocking attack effect, then restored Rondo (raw160 vs remaining120, weakness live). It won both diagnostic seats, but only one has a logged intervention. There were **zero** Ranger activations in 128 fresh attempts. Thus the counterline remains mechanically useful when needed, but the tested cuts do not justify promotion of either alternative 60. The small sample and distinct list draws preclude a universal conclusion; no qualified rate.

Prior diagnostic report: [Ranger break](agent45-ranger-break-native.md). Next: prioritize first meaningful attack / energy conversion, not another Ranger cut without evidence of a recurrent attack-effect bottleneck. Investigate rank10/32 actual early-turn traces and preserve the established baseline. No final deck nomination.
