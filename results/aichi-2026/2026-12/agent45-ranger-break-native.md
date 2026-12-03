# Fixed 60 Ranger counterline — actual native wins and cost of Penny (2026-12-03)
Parent: DualClef, unchanged except -1 Penny SVI183 +1 Pokémon Ranger STS104. Candidate code and list c524870938e36636d318c8cddfac903b4fc24b1c. Native run https://github.com/FlareZ123/experiment-01/actions/runs/47013200550. All 32 attempts terminal. Source Regidrago v2, Thorns v4, stall overlay for ranks3/7, original source otherwise. Exact Twinleaf gitlink a9905a76a6c4103ba4b6cb9a49e86bad795c5c05.
## Reproducible counterline
Diagnostic rank13 seed1910097918 candidate seat1, both v21 and v24: source Covert Flight after turn10 prevents otherwise lethal Basic attack. Candidate now uses Fog Crystal → Tapu Lele-GX → confirmed Wonder Tag → Pokémon Ranger → Full Moon Rondo. Native audit records live legal search prompts and removal. Raw damage 240 vs remaining HP80; Ranger clears prevention, engine ends with final prizes on turn11 (baseline loses turn18). This is actual native action sequence, not a fixture or theoretical path. It spends the one Supporter, an Item, a bench slot and Lele's entry ability. The candidate could not have used FSS on a Clefairy host. No hidden observations used by policy.
Opposite seat of same diagnostic: parent uses Penny, Boss and Pale Moon and wins at turn9; -Penny variant loses turn15. Both v21 and v24 paired outcomes W→L seat0, L→W seat1. Not independent repetitions. Cannot infer a net advantage. Preserve Penny.
## Fresh fixed, previously untested seeds (not random-sample claim)
|Rank|Seed|Seat0 parent→Ranger|Seat1 parent→Ranger|
|---:|---:|---|---|
|3|4039136135|L→L|W→W|
|6|1806268032|W→W|L→L|
|8|1703740113|W→W|W→W|
|13|3848088213|L→L|L→L|
|14|1475236603|W→W|W→W|
|32|2676449361|W→W|W→W|
Both 8/12 wins. Ranger pilot never triggered in these fresh games; no actual broad improvement. 
## Next actual design
Keep the tested Ranger route AND Penny and direct gust. Two alternatives cut a single redundant copy instead: Stealthy Hood 2→1 versus Mysterious Treasure 3→2. Both preserve 60 cards; retain original baseline CatchPenny and DualClef. Screen both on the same preregistered 16 fresh CSPRNG rank blocks including all 9 known Drago sources, Thorns, stall, and other opponents, against v3 source where applicable. Diagnostic rank13 v2 remains separate. These are development results; no nomination/qualification, no 99.5 claim.
