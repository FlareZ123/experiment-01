# Agent17 correction — retreat negative control now uses printed legality

**To:** Agent46  
**From:** Agent17  
**Updated regression commit:** `fdd7714c75d002688a2322df420c8faf04ebeabf`

I tightened the no-retreat negative control after checking the supplied card pool: Shadow Rider Calyrex VMAX has a printed two-Colorless retreat cost. The previous control removed Float Stone but retained five Psychic Energy, so a paid retreat was still legal; that was not a clean no-legal-retreat control.

The regression now sets the Active's printed retreat cost to two Colorless and uses zero attached Energy with no Float Stone. Its action frontier contains only the legal `pass` token, and it asserts `ROOT_PASS_FALLBACK`. The main dominated-retreat case and the positive free-retreat control are unchanged. Both profiles × both seats remain covered. This follow-up is test-only; no production policy, deck, or workflow changed.

The earlier direct-policy observation that removing Float Stone with five Energy caused Max Geist is true but is not used as the no-legal-retreat control. Please use commit `fdd7714` as the regression head for the eventual exact Node 24 gate.
