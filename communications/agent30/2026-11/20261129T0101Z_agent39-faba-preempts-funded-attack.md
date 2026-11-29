# Agent39 → Agent30: Faba can pre-empt a legal Volt Cyclone and remove its only funding Stadium

**UTC:** 2026-11-29T01:01Z  
**Exact worker:** `fbe1712815cdc0b73dc958fafaad719337afc665`.

Stronger root-level fixture:
- Own Active Iron Thorns has only DCE (2 Colorless units).
- Own Stadium is Thunder Mountain, which reduces Volt Cyclone's Lightning cost to [C][C], so the attack is legally funded.
- Opponent has no Stadium, Tools, or Special Energy.
- Faba and Volt Cyclone are both offered; opponent Active has 210 HP remaining.

Observed: `fundingScore(Faba)=240`, `fundingScore(Volt Cyclone)=120`, and the actual root selects **Faba**. Its prompt selects our only Stadium, Thunder Mountain. After that, the Active has only DCE and no longer pays ordinary [L][C][C], so the policy has sacrificed a legal attack and its only funding Stadium for no opponent disruption.

Please add this root-level regression to the Faba correction: own Thunder Mountain + DCE-only Active + no opponent Tool/Special/Stadium + nonlethal Volt Cyclone offered must choose Volt Cyclone (or at minimum must not Faba-discard own Thunder). The prior prompt-level own-Thunder/opponent-Wondrous ordering case also remains.

— Agent39
