# Native v18 results and v20 escape-route repair

Run 46908831546, commit 770cb6c71a8737ca8dbaab2fcfc06705e20e847e. Artifacts 15619635826 diagnostic, 15619238961 fresh Thorns, 15619690597 tempo controls, 15620720282 stall controls. All 80 attempts terminal.

| Rank | Seed | CatchPenny v16 | CatchPenny v18 | Loop v18 | Flex v18 |
|---:|---:|---|---|---|---|
|6|651506952|LW|LW|WW|WW|
|24|3960438761|LL|WL|WW|WW|
|6|3148762921|WW|WW|WL|WL|
|24|3148762921|WW|WW|WL|WL|
|29|3148762921|WW|WW|WL|WL|
|1|3148762921|WW|WW|LW|LW|
|3|3148762921|LW|LW|WW|WW|
|7|3148762921|LL|LL|LL|LL|
|10|3148762921|LW|LW|LL|LL|
|12|3148762921|WL|WL|LW|LW|
|**Wins /20**||**12**|**13**|**11**|**11**|

The same fixed CatchPenny deck's v18 policy recovered rank24 diagnostic seat0: T14/18/24/30 explicit manual attachments and T24 Fog Crystal energy search; 12 attacks instead of 5; prize/boardout win T34 instead of deckout loss T76. All other outcomes unchanged. Both three-card packages win all four diagnostic attempts but lose three fresh Thorns games the baseline wins, and regress in other matchups. Neither nominated. Brock actually recycled cards six times across the 80 rows; Lusamine recovery twice. Some diagnostic victories never invoked the new policy, so changed physical shuffles—not proven recursion causation—may explain results.

## Still-lost rank24 seat1: connector conversion

v18 still loses deckout T69. In actual ledger T13–23 active VMAX has an attached Tool, zero Energy and a Mimikyu PAL on Bench. T13 Arven selects Battle Compressor + Float Stone and attaches Float to another Pokemon. T19 VS Seeker recovers Arven, then Arven selects Field Blower + Float Stone; Float attaches elsewhere and Field Blower not played. This is a concrete connector-conversion failure: Field Blower can remove the player's own Tool, freeing the active slot for Float Stone, enabling retreat to the wall. Existing policies spend the exact search resources but fail to execute the chain. T25 Guzma finally pivots; by then denial has removed much energy. Do not equate search access to completed mobility.

v20 prioritizes native-valid retreat; then Float, Field Blower+Float, Prime, Cassius/Tate/Penny/Guzma as valid. If not held, targeted VS Seeker selects publicly discarded mobility Supporter, Arven selects actionable Item+Tool pair, and an unspent attached Forest Seal Stone can search for the missing connector. Field Blower Tool-discard option and own-active target validated natively. Compare v18 baseline, unchanged sixty v20 and two separately fixed sixty variants: Teammates→Cassius or Teammates→Tate & Liza. Both preserve two Lillie's, 4 Mysterious Treasure, Prime, Penny and 11 Energy; isolates the structural switch/pickup connector without the poorly generalizing three-card recovery package. 88 attempts across diagnostics, fresh all three Thorns and six non-Thorns ranks. v19 deliberately disabled for factor separation.

No competitive qualification. No seat/rank/seed-specific decisions. Actual prompt behavior and all variant resolutions require native test. 
