# Gatekeeper independent available-field readout

Run [47633193596](https://github.com/FlareZ123/experiment-01/actions/runs/47633193596) at 4662f35438c6e16b1e6079558bedf827b95df9e9. Raw group artifact IDs 15981131085,15980910978,15980656740,15980607096,15980344705,15979694920,15980564223,15980388336. Original aggregator mistakenly traversed inner summary objects; corrected 13fc3147d2b18d22bd304e283f9ed33a9fc29cff. Independently parsed only list-valued block summaries: 232 unique rows, 226 terminal, 6 unresolved, no observed source hash mismatch on pairs with hashes. No qualification. One fresh seed per rank, both physical seats, same fixed lists.

| Arm | W | L | U |
|---|---:|---:|---:|
| LabLean |49|9|0|
| LabLean V2 |48|10|0|
| Gatekeeper generic |46|9|3|
| Gatekeeper V2 |46|9|3|

Same-list LabLean v2: 47 WW, 8 LL, 2 WL, 1 LW versus incumbent. Gatekeeper generic and v2 each 43 WW, 6 LL, 3 WL, 3 LW, 3 WU. Only one custom intervention dispatch in broad field (rank2 seat0 Gatekeeper V2 finish-lock-ko). V2 pilot not credited for list performance. No promotion; LabLean retains highest completed screen W. Rank1 all arms lose both seats; shared rank10/21/27/32 losses merit work. Gatekeeper exchanges some Drago wins for stall and rank30 losses, not a robust upgrade. 

Seat0 then seat1 in cells (W candidate win, L loss, U unresolved):
| Rank | LabLean | LabLean V2 | Gatekeeper | Gatekeeper V2 |
|---:|:---:|:---:|:---:|:---:|
|1|LL|LL|LL|LL|
|2|WW|WW|WU|WU|
|3|WW|WW|WW|WW|
|4|WW|WW|WW|WW|
|5|WW|WW|WW|WW|
|6|WW|WW|WW|WW|
|7|WW|WW|WL|WL|
|8|WW|WW|WW|WW|
|9|WW|WW|WW|WW|
|10|LW|LW|LW|LW|
|11|WW|WW|WW|WW|
|12|WW|WL|WW|WW|
|13|WW|WW|WW|WW|
|14|WL|WW|WW|WW|
|15|WW|WW|WW|WW|
|16|WW|WW|WW|WW|
|17|WW|WW|WW|WW|
|18|WW|WW|WW|WW|
|19|WW|WW|WW|WW|
|20|WL|WL|WW|WW|
|21|LL|LL|WL|WL|
|22|WW|WW|LW|LW|
|23|missing|missing|missing|missing|
|24|WW|WW|WW|WW|
|25|missing|missing|missing|missing|
|26|WW|WW|UU|UU|
|27|WL|LL|WL|WL|
|28|missing|missing|missing|missing|
|29|WW|WW|WW|WW|
|30|WW|WW|LW|LW|
|31|WW|WW|WW|WW|
|32|WL|WL|WL|WL|

Rank26 four Compact-derived cells failed at root prompt dispatch because tax observer overwrites native rank26 observer; the new shared callback composes both. Rank2 two Compact-derived cells aborted CANNOT_USE_POWER after 415 actions. That is not a game loss. Re-run only the broken rank26 cells, rank2 with revised source runway (not directly replacing the old source result), and trace the common difficult cases rank1,7,27,30. This diagnostic panel is not independent confirmation. 
