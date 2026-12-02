# Wall recursion v18: fixed-60 package test

## Mechanism

Actual v16 rank24 seed3960438761 seat0 and seat1 both lost by deckout despite ending on solo Mimikyu PAL, 0 damage. Seat0 ended with deck counts 0:0, own hand 13, opponent hand 7; seat1 ended own deck 0 vs opponent 3 and own hand 13. Rank6 seed651506952 seat0 v16 lost deckout with opponent 4 cards. See run 46870878363 artifacts 15596349559 and 15598243473. Rank24 opponent repeatedly used Plumeria, Team Flare Grunt and Lusamine; wall attacks ceased when no Energy remained. A zero-damage wall is not sufficient against the deck clock.

Two fixed candidates preserve Prime Catcher/Penny, 4-4 Shadow Rider, double Safeguard Mimikyu, all 11 Psychic Energy and four Fog Crystal. Both replace Teammates, fourth Mysterious Treasure and second Lillie's Determination with Brock's Grit, Lusamine and a partner:
- Loop: second Lusamine can recover the first plus another Supporter or Stadium.
- Flex: Tate & Liza offers shuffle/draw five (better late deck refill than draw eight at six prizes) or switching. Only one Lusamine; no claimed infinite loop.
Brock TEU 135 shuffles six Pokémon/basic Energy from discard into deck; relevant to denial and deckout, not vulnerable to Eri as an Item. Native support/actual executions to be tested. Card database lists all three printings Expanded legal; physical native resolution must still pass.

The opt-in v18 policy selects supported refill by visible deck/hand/discard counts, explicitly recycles up to six legal cards (Energy first), recovers Supporters/Stadium via actual Lusamine prompt, and conserves these resources on a closed wall. Fog Crystal search selects Psychic only from an authorized prompt. It does not read opponent hidden identities. This is a developmental heuristic, not a solved game policy.

## Experimental design

Run baseline Catcher/Penny v16 and the same deck v18, plus both fixed-60 variants v18, on same seed and physical seats. Two retrospective hard Thorns blocks and fresh seed 3148762921 on ranks 6/24/29, 1/10/12 and 3/7. 80 attempts, bounded 950 actions. v17 intentionally disabled to isolate v18 package effects (and because v17 native result is not yet known). Compare only actual terminal rows, retain errors/timeouts as failures; investigate mechanism of improvements. No claimed nomination or competitive qualification.
