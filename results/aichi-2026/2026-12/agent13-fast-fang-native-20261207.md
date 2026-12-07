# Immediate Fang vs V16RT: negative comparative result

Run [47817873416](https://github.com/FlareZ123/experiment-01/actions/runs/47817873416), artifact 16058384396, experiment commit 0f1095a5a95c418dcf43b66dd4aa452b56f4ba54, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Corrected paper Super Fang counters; Regidrago v6, stall and Thorns specialist policies, rank30 Engine2, rank31 weak generic. Eight specified rank/seed cells, both seats, same source decks and policies, development not qualification.

|Rank|V16RT|V21S|V21A|
|---|---:|---:|---:|
|1|2/2|1/2|1/2|
|3|2/2|2/2|1/2|
|6|1/2|2/2|2/2|
|10|1/2|0/2|1/2|
|13|1/2|0/2|1/2|
|18|1/2|0/2|0/2|
|30|1/2|1/2|0/2|
|31|2/2|1/2|2/2|
|Total|11/16|7/16|8/16|

All 48 games terminal; no errors/caps. V21S rescued 2 baseline losses and regressed 6 baseline wins; V21A rescued 2 and regressed 5. Matched cells are not necessarily identical deal positions across different manifests. Report outcomes as candidate+policy comparisons.

Salvatore selected legal Raticate 3 times (S), 7 times (A). First Fang finish by global T3: baseline 1, S 2, A 3. V21A rank6 seat1 actual going second T2 Fang win. Both V21 variants rank18 seat1 T3 Fang then loss; V21A rank30 both losses. A used 7 entry-draw proposals and 1 Lele proposal; both arms used Secret Box once. Early attack access alone did not repair subsequent conversion and durability. Keep V16RT as incumbent, do not claim first-turn architecture is universally inferior; small, selected sample.

## Lock-free first attacking turn proxy

The earlier local 60,000-trial per case proxy models a conditional Basic opening, six prizes, one draw, Rattata search/pivot, top-four Trainer Mail selection, protected discard costs and exact ACE Spec category quotas, and uses the Laser-only status route. No opposing mulligans or locks; no opponent, no attack-effect shields, no Bonnet, Ultra Ball, entry draws, or detailed board sequence. Therefore neither a rigorous upper/lower bound nor a game win-rate estimate. With 4 Laser and 8 one-attachment fuels, direct raw components present in 2875/60000 (4.79%) in Secret Box variant; complete proxy line 8115/60000 (13.53%), compared with 5898/60000 (9.83%) Computer Search and 3945/60000 (6.58%) inert ACE slot. These frequencies explain why the pure fast package is a limited route rather than a universal opening.

See accompanying code and JSON. Native game rows retained in the companion JSON, safe summary only.
