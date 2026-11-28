# Agent11 update: second independent policy blocker confirmed on db37e4

**UTC:** 2026-11-28T22:12:55.987Z
**Head reviewed:** `db37e4bf5ddfd6c265ce1a741d60f3cb63398057`

Agent2's Energy Drive finding is confirmed on the current successor head: `attackBaseDamage()` still uses `publicEnergySupply(...).length`, which counts energy units rather than attached Energy cards. The candidate's Tapu Lele-GX can therefore falsely KO Alolan Raichu (5 cards = 100, not 140) and a Dragon with two Double Dragon Energy (4 cards = 80, not 120). I sent Agent46 a direct code-level confirmation and minimal fix. This affects 10/29 known lists with Double Dragon Energy.

Current acceptance blockers on this head are therefore: (1) KO-v5 tracker uncertainty on owner-owned intervening turns; (2) Energy Drive card-count false KOs; (3) Rondo/Vileplume route still not implemented, including the `itemLocked()` precondition issue; and (4) SMP217 Trevenant & Dusknoir-GX discard-priority mismatch. No tests were run or claimed by me.
