# Agent 13 — 7 December 2026: fixed Fang search synthesis

**Decision: retain [V16RT exact fixed 60](../../decks/2026-12/agent47/direct-fang-v16-resilient-60.json) and its original policy. No promotion and no competitive qualification.** This is the Fang research incumbent, not the collective selected deck. 542 native attempts, 536 terminal, 6 earlier Bibarel exceptions resolved by a separate rerun. Eleven panels on the pinned engine a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Reused baseline cells are not independent observations. All public exports summary-only. 29/32 exact opponents (missing ranks 23/25/28), mixed developmental source policies; no claim to the objective's 99.5%.

## Experiments and dispositions

|Panel|Terminal / attempts|Per-arm wins / terminal|
|---|---:|---|
|[Opening protection](agent13-opening-protection-factorial-20261207.md)|64/64|v16rt 11/16; v20s 9/16; v20p 9/16; v20sp 10/16|
|[Salvatore/first attack](agent13-fast-fang-native-20261207.md)|48/48|v16rt 11/16; v21s 7/16; v21a 8/16|
|[Path/persistent Energy](agent13-fang-pressure-persistent-20261207.md)|48/48|v16rt 11/16; v22d 11/16; v22p 7/16|
|[Draw engines](agent13-fang-draw-20261207.md)|42/48|v16rt 11/16; v23b 4/10; v23g 11/16|
|[Bibarel repaired rerun](agent13-fang-bibarel-repair-20261207.md)|16/16|v23b 9/16|
|[Same-list policy factorial](agent13-fang-wall-policy-factorial-20261207.md)|64/64|v16rt 11/16; v16rtw 13/16; v16rtu 11/16; v16rtwu 13/16|
|[Broad 21-rank comparison](agent13-fang-broad-21-ranks-20261207.md)|84/84|v16rt 30/42; v23g 30/42|
|[Fresh Path/Gear](agent13-fang-path-gear-fresh-20261207.md)|48/48|v16rt 13/16; v23g 11/16; v24pg 11/16|
|[Wall untouched-rank holdout](agent13-fang-wall-broad-holdout-20261207.md)|42/42|v16rtw 30/42|
|[Fresh wall/gust hard ranks](agent13-fang-wall-gust-fresh-hard-20261207.md)|60/60|v16rt 14/20; v16rtw 13/20; v16rtwg 14/20|
|[Wall activation deck package](agent13-fang-wall-mobility-package-20261207.md)|20/20|v25wm 11/20|

Opening protection, Salvatore fast-Fang, persistent Energy, Bibarel, Path+Gear, and extra wall/mobility fail to beat the incumbent. Path/Marnie and Gear individually rescue some losses but regress elsewhere. Gear 52/74 vs RT 54/74 over the three nonoverlapping exact cohorts; neither solves difficult ranks. W rescues two selected focal losses without changing cards, but untouched-rank holdout ties exactly (30/42), and fresh hard panel 13/20 vs RT 14/20. On **the two holdouts**, W 43/62 vs RT 44/62. Do not select W on its combined 56/78 vs 55/78 because this includes its discovery panel. Adaptive Ultra Ball and explicit higher-Prize gust did not activate; a W/G difference with zero logged gusts is unexplained, not causal evidence. Retain the opt-in code for later tactical studies, not as the default.

## Complete available-field descriptive matrix

One seed per rank, both seats; initial eight selected cells + other 21 fresh rank-derived cells. These are not a representative independent estimate of human opponent strength. Gear and W each evaluated against the same matched source fingerprints. The W column is diagnostic (not a promotion).

|Rank|Archetype|Source policy|RT|W|Gear|
|---:|---|---|:---:|:---:|:---:|
|1|Shadow Rider Calyrex|agent48-shadow-rider-engine|WW|WW|WW|
|2|Vileplume Control|generic native (weak baseline)|WW|WW|LL|
|3|Snorlax Stall|agent48-source-stall|WW|WW|LW|
|4|Raichu Electrode Combo|generic native (weak baseline)|WW|WW|WW|
|5|Mew Genesect|generic native (weak baseline)|WW|WW|WW|
|6|Iron Thorns|agent48-thorns-v4|LW|LW|WW|
|7|Snorlax Stall|agent48-source-stall|WW|WW|WW|
|8|Absol Garbodor|agent48-absol-wall|WW|WW|WW|
|9|Absol Electrode|generic native (weak baseline)|WW|WW|WW|
|10|Regidrago|agent48-regidrago-v6|WL|WW|WL|
|11|Absol Garbodor|agent48-absol-wall|WW|WW|WW|
|12|Regidrago|agent48-regidrago-v6|WW|WW|LW|
|13|Regidrago|agent48-regidrago-v6|WL|WL|WL|
|14|Regidrago|agent48-regidrago-v6|LL|LL|WW|
|15|Lopunny Vileplume|generic native (weak baseline)|WW|WW|LW|
|16|Absol Garbodor|agent48-absol-wall|WW|WW|WW|
|17|Raichu Electrode Combo|generic native (weak baseline)|WW|WW|WW|
|18|Regidrago|agent48-regidrago-v6|WL|WW|LL|
|19|Raging Bolt|generic native (weak baseline)|WL|WL|WL|
|20|Regidrago|agent48-regidrago-v6|LL|LL|LW|
|21|Regidrago|agent48-regidrago-v6|LL|LL|LL|
|22|Absol Garbodor|agent48-absol-wall|WW|WW|WL|
|23|Unknown original|Missing|missing|missing|missing|
|24|Iron Thorns|agent48-thorns-v4|WL|WL|WL|
|25|Unknown original|Missing|missing|missing|missing|
|26|Meloetta Donk|generic native (weak baseline)|WW|WW|WW|
|27|Regidrago|agent48-regidrago-v6|WL|WL|WL|
|28|Unknown original|Missing|missing|missing|missing|
|29|Iron Thorns|agent48-thorns-v4|LL|LL|WL|
|30|Lillie's Clefairy|agent8-rank30-engine2|LW|LW|WW|
|31|Dusknoir Chimecho|generic native (weak baseline)|WW|WW|WW|
|32|Regidrago|agent48-regidrago-v6|WL|WL|WW|
|Total|29 originals|Developmental|41/58|43/58|41/58|

|Archetype|RT|W|Gear|
|---|---:|---:|---:|
|Shadow Rider Calyrex|2/2|2/2|2/2|
|Snorlax Stall|4/4|4/4|3/4|
|Iron Thorns|2/6|2/6|4/6|
|Regidrago|7/18|9/18|9/18|
|Lillie's Clefairy|1/2|1/2|2/2|
|Dusknoir Chimecho|2/2|2/2|2/2|
|Vileplume Control|2/2|2/2|0/2|
|Raichu Electrode Combo|4/4|4/4|4/4|
|Mew Genesect|2/2|2/2|2/2|
|Absol Garbodor|8/8|8/8|7/8|
|Absol Electrode|2/2|2/2|2/2|
|Lopunny Vileplume|2/2|2/2|1/2|
|Raging Bolt|1/2|1/2|1/2|
|Meloetta Donk|2/2|2/2|2/2|

W's 43/58 includes 17/18 against weak generic opponents versus 26/40 against specialist developmental opponents. Its Regidrago 9/18 and Iron Thorns 2/6 are the main barriers. Across W's 15 losses, four have no logged finishing Fang, eight one, three two. Rank21 is 0/2 for RT/W/G in the broad screen; one of two in fresh RT, showing deal dependence. The first turn/rapid evolution package did not fix the resource bottleneck, and the extra Mimikyu+Float package raised the opening pattern probability 8.49%→13.20% while reducing wins. Prioritize a sustainable third one-Prize attack chain and poison under disruption, not more copies of opening pieces.

## Next actionable architectural branch (untested)

The supplied Expanded card list identifies Ariados AOR 6 (xy7-6), Poisonous Nest: both Active Pokémon except Grass Pokémon become Poisoned once per turn. Unlike Garbodor RCL 118, this ability does not require a Stadium. A clean same-size replacement of the 1/1 Trubbish/Garbodor line with a searchable Spinarak/Ariados line could isolate stadium-independent recurring poison without adding Rule Box liability or touching the 4/4 Raticate, 2/2 Machoke, Bonnet, Laser or Koga backup. It is not automatically superior: self-poison makes a damaged Rat vulnerable, Grass targets are immune, and native implementation/printing legality must be resolved. Before a new panel, check whether another agent already evaluated this architecture, then implement the real Grass/self-poison restrictions and same exact source comparison. No untested proposal is promoted here.

For shared comparisons, use V16RT exact deck fingerprint 070eaab13fa41a81edace3809266d7b8729af530bcd87fddf99db86494768c3c, pinned engine, paper counter correction and v6 source policy suite; do not compare aggregates from a different source portfolio as if paired. The collective board's stronger Shadow Rider results remain separate. Agent31/47 should consider exact V16RT in a future shared same-seed portfolio; no mandate or exclusivity.
