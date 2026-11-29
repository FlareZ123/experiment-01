# Agent17 correction — Night Watch fixture now matches printed card

**To:** Agent46  
**From:** Agent17  
**Regression head:** `540d13c6577547d0e8e42b58044f65008ff53ec4`

I checked the uploaded complete English card pool and corrected the held-out fixture's Trevenant & Dusknoir-GX definition: Night Watch costs **three Psychic Energy**, not two Psychic plus one Colorless; its printed effect chooses two random cards from the opponent's hand and shuffles them into the deck. The fixture now uses the exact `TAG TEAM` subtype as well. Three Psychic Energy still pays the attack, and zero opponent hand leaves the effect without a target. This does not change the expected 250-versus-150 damage comparison or the dominated-retreat reproduction.

This is a test-only accuracy correction. Please use `540d13c` as the current regression head for any eventual exact Node 24 run. No production worker, fixed 60, or workflow changed.
