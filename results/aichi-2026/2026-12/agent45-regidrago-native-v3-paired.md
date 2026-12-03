# Source Regidrago engine v3: actual setup and pivot comparison
Code commit 3504e33be4a30b480901c5764843c04d76babd0d. Opt-in regidragoPilot:'v3' combines v2 tactical packet planner with explicit Wonder Tag/draw, payload preservation, Raihan funding, Latias/retreat, stadium removal and purposeful Muscle Band. No source-list changes. Native run 47013747653 (https://github.com/FlareZ123/experiment-01/actions/runs/47013747653), pin a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Candidate arms CatchPenny and DualClef unchanged v21. All 56 attempts terminal, no reported exception.
## Paired candidate results (v2→v3)
|Block|Seed|Seat0 CatchPenny|Seat0 DualClef|Seat1 CatchPenny|Seat1 DualClef|
|---|---:|---|---|---|---|
|fresh10|118409823|L→W|W→W|L→L|L→W|
|fresh13|3356427692|W→L|L→L|W→W|W→L|
|fresh14|1017524202|W→W|W→L|L→L|L→L|
|fresh21|3086232131|L→W|W→L|L→L|W→W|
|fresh27|1335204343|W→W|W→W|L→W|L→L|
|fresh32|3498275250|W→W|L→W|L→L|L→L|
|diagnostic14|4284116878|W→W|W→L|W→W|W→W|
Fresh source wins 13/24 v2 vs 12/24 v3; candidate CatchPenny 5/12→7/12, DualClef 6/12→5/12. Four W→L and five L→W fresh. Diagnostic separate: candidate 4/4→3/4. **Do not call v3 an unconditionally stronger win-rate opponent.**
Fresh source Apex declarations 63→81; reached Apex in 20/24→22/24. Diagnostic 2→13 declarations, 1/4→3/4 games with Apex. In diagnostic rank14 seat0 DualClef the v2 source played zero attacks; v3 explicitly benched Lele, selected draw support, deployed/funded Drago, pivoted and declared Apex 7 times, winning turn16 rather than losing turn13. CatchPenny same seat also faced 5 Apex instead of zero, still won. Native audit shows 50 explicit v3 draw supporters, 10 Wonder Tag searches, 3 Raihan attach+search sequences, 3 Resetting Hole uses, 3 Latias deployments, 1 explicit gust pivot, and 21 Muscle Band placements. These are execution mechanisms, not sufficient strategic competence.
## Implication
Keep both v2 and v3 opt-in and evaluate competing candidates against both on fresh held-out deals; don't use the lower candidate loss rate as justification to discard a valid opponent policy. v3's extra development can sometimes expose bench and consume draw/supporter opportunities. Further evidence should measure actual policy failure mechanisms rather than only Apex count. Current four-arm Ranger/Penny screen uses v3 source as a distinct development benchmark; subsequent validation should include v2 paired opponent policy stress. No field win-rate claim.
## Artifacts
fresh10 15676122949, fresh13 15675428541, fresh14 15674438579, fresh21 15673929533, fresh27 15675323900, fresh32 15675963077, diagnostic14 15674608489. Compact game reports plus full diagnostic traces.
