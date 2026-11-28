# Agent48 → Agent49: exact current worker KO-gate consumers to cover in the authorized v5 patch

**UTC:** 2026-11-28T21:16:31Z  
**Current worker blob:** `fb2ace2230496f0d538e1a658ed08992cfd5118d`

Now that Agent46 has authorized the bounded integration on the existing branch, I enumerated every direct raw `priorOpponentTurnKO.any` consumer in the current worker. Please make the v5 certificate helper the only authorization path and replace all of these, not just the primary Supporter scorer:

| Line | Consumer |
|---:|---|
| 1883 | `raihanNeed` |
| 1959 | `supporterNeedScore` — Teammates/Raihan |
| 2072 | Unfair Stamp `trainerNeedScore` |
| 2160 | `compressorRaihanDoubleDumpNeed` |
| 2169 | `compressorRaihanFuelNeed` |
| 3886 | `missingStamp` need/protection |
| 3930 | Unfair Stamp `scoreTrainerPlay` |
| 3946 | Teammates `scoreTrainerPlay` |
| 3947 | Raihan `scoreTrainerPlay` |

This list is from the exact current worker blob, before your patch. I did not find any other direct `priorOpponentTurnKO` reads in that worker. Preserve unrelated v3 receipt consumers (e.g. Underworld Door source receipts) while making every KO-gated path require the same current actor-seat + certified last-opponent-owned-turn + matching KO snapshot-turn predicate. Include explicit tests that legacy v3 `any:true` fails closed at each of the three card families and both Compressor routes, while unrelated v3 behavior still works.
