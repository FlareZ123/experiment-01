# Native Catcher/Penny v16 result and Regidrago tempo v17 (2026-12-02)

## Completed v16 paired experiment

[Run 46870878363](https://github.com/FlareZ123/experiment-01/actions/runs/46870878363), research SHA 4938bf65807ac6bba5b84b078eb9143ea190f28e, pin a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Actual terminal results from all eight downloaded artifacts; candidate fixed Catcher/Penny deck hash e12dbaf7bc036b643956a2e09929ffb266ff31a54f0eed2381680d98c1ef0890. Letters are physical candidate seats 0,1, not first/second.

| Rank | Seed | v15 | v16 | Artifact |
|---:|---:|---|---|---:|
|3|3960438761|WW|WW|15599356101|
|6|651506952|LW|LW|15598243473|
|6|3960438761|WL|WW|15598785478|
|7|3960438761|WW|WW|15599686189|
|10|651506952|LW|LW|15598950562|
|10|3960438761|WW|WW|15597703253|
|12|3960438761|WW|WW|15598658415|
|24|3960438761|LL|LL|15596349559|
|**Wins /16**||**11**|**12**||

All 32 attempts terminal and no errors. v16 rescues rank6 fresh seat1, with Prime Catcher at T3 (opponent bench index0, own Mimikyu index1), 7 attacks vs 4 and deckout win T64 rather than loss T57. Original rank6 seat0 remains a deckout loss T63, only one attack vs five in v15. Original rank10 seat0 remains prize loss T11, despite two attacks instead of zero. Rank24 both seats remain deckout losses. No qualified rate; only two seed values, six original ranks, developmental pilots.

## Actual original rank10 failure after v16

Read artifact 15598950562, v16 seat0 full synthetic trace and game ledger. Root-action ordinals are zero-based in the game ledger, trace step numbers are one-based.

- T1, roots 8 and 9: candidate benches Mimikyu then Wobbuffet alongside the sole active Shadow Rider V. Opponent reveals Latias ex at setup; archetype not yet certain. Both passive techs consume space.
- T3 start: opponent has Latias active, 4 Bench including Drago V with 1 Grass and two other Drago V, Parallel City stadium; candidate has 1 Psychic on active V and a held VMAX, another V, Arven, Prime Catcher, Psychic. Root 35 evolves the active before establishing second V; root 36 Underworld Door sends Psychic to Mimikyu, the only other Psychic recipients then available are the defensive techs. Root 39 benches second V. Arven/Fog converts one Psychic, but root49 manual goes to benched V; no attack T3. The lower engine's earlier preserve condition needs another VMAX already present. The bench is now congested.
- T5, roots 75–76: manual funds active VMAX to two Psychic, then a retreat to benched V discards both Energy. Opponent already has Drago VSTAR with two Grass. Root88 Shadow Mist does 10 to Latias; opponent attaches basic Fire and attacks T6, then uses its extra-turn attack sequence. Thus paying two Energy did not prevent that route.
- T8, after V knockout: own active VMAX one Psychic and 60 damage; Wobbuffet bench. Raihan is in hand, public own discard contains Psychic and native own previous-opponent-turn-KO flag is true. Door goes to Wobbuffet before Clefairy appears; Mysterious Treasure discards the live Raihan, searches Clefairy, manual funds VMAX to two. Pass; no Rondo. Opponent collects remaining prizes T9–11. The native trace establishes these choices, not a counterfactual outcome.

## v17 testable solution

Use the identical fixed 60 and v16 baseline. New opt-in candidate overlay:
1. Preserve one opening Bench slot when the sole Shadow Rider V starts against visible Latias/Dragon and one redundant defensive tech already occupies Bench. Establish alternate V before Door if room remains for Clefairy. Keep an Energy-ready Shadow Mist V only through early underfunded Drago turns with a feasible alternate engine.
2. On visible Regidrago, seek Clefairy via an authorized Fog Crystal or Arven Item+Tool search, prioritize valid Forest Seal Stone host and Rondo funding, and avoid spending two retreat Energy for a non-KO Shadow Mist. Door/manual, conditional live Raihan and FSS are distinct resources. Native prompts must validate. No pre-search deck/Prize identities used.
3. When a ready Clefairy and public benched Dragon target have a projected Rondo KO, use Prime Catcher/Guzma with validated self/opponent choices; conservative guard for visible ability lock, unknown HP-changing Tools, active post-Apex attack effects. These estimates are not rules guarantees.
4. Preserve actually live Raihan in Mysterious Treasure discard scoring. The conditional Raihan route uses the public prior-turn-KO flag and actual discard Energy, not an assumed knockout.

The new workflow pairs v16/v17 across both physical seats, the two rank10 diagnostic seeds, one fresh common seed across all nine authenticated Regidrago lists (10,12,13,14,18,20,21,27,32), and three non-Drago controls (3,6,7). 56 attempts bounded at 950 actions; diagnostic rank10 seat0 full traces. Existing v16 is unchanged unless explicitly enabling v17. New policy is unproven until actual native results; do not nominate by this design alone.

The v17 helper unit tests cover early denial, space contention, paid pivots, opening tech reservation, Rondo threshold/Tool uncertainty, and live Raihan protection. No final 60 or 99.5% rate established.
