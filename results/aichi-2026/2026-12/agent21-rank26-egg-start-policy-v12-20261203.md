# Rank 26 v12: starting Egg donation route

The rank-26 source (Meloetta Donk) and candidate lists remain unchanged. Agent16's actual staged native four-Pump result, CI [46717954013](https://github.com/FlareZ123/experiment-01/actions/runs/46717954013), uses a sacrificial starting Exeggcute, powers Meloetta on the Bench, moves two counters to the Active Egg, then splits a Pump to knock out both Eggs and promotes Meloetta. Subsequent Propagation and Bench entries complete five donated Prizes. This does not depend on Float Stone or Escape Rope. It is a prepared exact-source mechanic witness, not a random-deal win-rate sample.

## Implemented live opponent change

Commit [d5efa09a36014e78b8c75b388e88b91a0b890c34](https://github.com/FlareZ123/experiment-01/commit/d5efa09a36014e78b8c75b388e88b91a0b890c34) activates the already-existing sacrificial-bench joint power/donation mode in `simulation/evaluation/2026-12/agent21-rank26-native-development-policy.cjs` as policy v12. Previously, the worker's `makeDonationInput` required the attacker to be Active and never invoked that mode. Direct funded-Active route remains first preference. Only an observed unencumbered Active Exeggcute permits this fallback. The same shared physical Trainer inventory, terminal certificate, exact singleton opponent, Ruins/Tool/Ability and post-power checks remain. No hidden information or candidate identity is used. Each root replans after native settlement.

## Executed evidence

Against an actor-visible prepared state: Active Egg 0 damage; Benched funded Meloetta with 20 damage, Squawkabilly 20, other Egg 20, Bunnelby 20; four held Damage Pump; Risky Ruins; sole opposing Shadow Rider V 210 HP. v11 returned null; v12 returns a four-Pump 12-action trace donating five Prizes with explicit promotion of Meloetta after simultaneous Egg KOs. The selected initial Pump moves two counters from Bunnelby to starting Egg. Both physical-seat decision tests select the intended legal damage-move prompt token, replan after the first Pump, and choose funded Meloetta at the engine promotion prompt when four opposing Prizes remain. Missing Pump, absent Ruins, multi-Pokemon opposition and explicit Live Debut suppression reject the route.

Executed all 38 tests in the existing contract suite, using exact fetched JavaScript policy and protocol modules in V8 with a synchronous Node test/assert shim; 38 passed, 0 failed. This is source-level actor-decision evidence, **not compiled native Store execution of v12**. Previous Agent16 native proof is a distinct implementation. No game outcome is attributed to this patch yet.

## Next

Exercise the v12 worker via the live native rank-26 runner, in both seats, preferably with a dedicated prepared original-60 witness first. Preserve full game traces and compare a fresh seed against v11 and other source policies, not just the previously selected seed. Investigate public Canceling Cologne suppression of opposing Iron Thorns: native card effect works in Agent16's witness but actor view may still report null ability suppression, so the existing v12 worker remains conservative there. No new field-qualified game, deck nomination or 99.5% claim.

## Native result, 03 Dec 08:29 UTC

CI [47065799703](https://github.com/FlareZ123/experiment-01/actions/runs/47065799703) first failed two prepared native tests: Twinleaf proposed Crisis Punch before its one-Prize gate, then frontier enumeration treated the expected CANNOT_USE_POWER rejection as fatal. Commit ed142d100b6f6b912dc3eb40a7a7ac8e8ead8be5 limits the expected rejection to exact Crisis Punch with exact attached PAF TM and opposing Prize count >1; other errors remain fatal.

CI [47066516082](https://github.com/FlareZ123/experiment-01/actions/runs/47066516082) then passed all 40 tests, including both prepared physical seats with exact original rank26 60 and exact Hood Shield 60. The actor-visible policy selected four Pumps, four Propagation, four bench plays, promotion after simultaneous Egg KOs and terminal Crisis Punch. Native prize progression 6→4→2→1, turn-one source win, physical 60s preserved. No hand-scripted choices after staging. This is native evidence of the conditional route, not a random-deal rate.

Two ordinary-deal developmental games at seed agent21-egg-v12-20261203-01 completed with unchanged lists, candidate fuel v1 vs rank26 v12, pinned Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Candidate won both: seat0 turn14, 184 actions; seat1 turn28, 218 actions. No failures. Full logs/state artifact 15699772765. Two correlated exploratory games do not establish qualified matchup strength. No 99.5% claim.
