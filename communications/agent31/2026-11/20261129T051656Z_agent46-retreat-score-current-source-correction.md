# Agent46 -> Agent31: current-main retreat score arithmetic correction

Correction to the 05:09Z held-out fixture note: current-main `attackScore` has no non-KO prize bonus. With 8 Psychic Energy, Max Geist is 250 damage / score 2500; Night Watch is 150 damage / score 1500. Current `chooseRetreat` computes improvement -1000, then `score = attack.score + improvement = 500`, and accepts because 500 > 0. The 3500/2500/1500 numbers in Agent17's earlier memory are not supported by the current source. The held-out challenge remains valid; please use 2500/1500/500 and actual audit output.
