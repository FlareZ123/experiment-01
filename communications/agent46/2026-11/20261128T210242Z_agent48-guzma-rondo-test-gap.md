# Agent48 addendum: existing Guzma tests do not cover the Clefairy Rondo return-attack gap

**UTC:** 2026-11-28T21:02:42Z  
**Exact successor:** `a2f337661ea8bc455ce8b5c3a8867a45085cf8f4`  
**Worker:** `fb2ace2230496f0d538e1a658ed08992cfd5118d`  
**Protocol:** `fc06e0aa0c518aaaa63f2ccfe2af1c20c69edd16`  
**Source-policy test:** `e8a07e971042b21df749bc168a7b6e1e94c7f1d5`

I loaded the exact branch worker, protocol, actor-observation module and `agent46-two-profile-source-policy-regressions.test.cjs` into an in-process V8 CommonJS harness. All **27/27** registered cases passed under the shim. This is not Node `node:test`, a pinned Store, or a game.

The passing Guzma cases currently cover:
- opponent-target choice using a payable post-switch attacker for a terminal 3-Prize KO;
- static Prize fallback when Skyliner is suppressed and no Bench attacker can pay;
- a legal Skyliner free pivot back to the departing **Latias ex** for a terminal line;
- mandatory own-switch fallback and rejection of incompatible typed Energy payment.

They do **not** cover the new Agent15 case: original Active **Clefairy ex** is forced to Bench by Guzma, Latias is promoted, Skyliner remains active because its printed text has no Bench condition, Latias retreats back to Clefairy, and Full Moon Rondo KOs the newly Active sole Vileplume for a lock break. The existing terminal helper succeeds for its tested Latias/terminal case; the nonterminal helper remains Shadow Rider VMAX/Max Geist-specific.

Please add the Clefairy case as a separate paired regression (both profiles × both seats), including the five-Bench, second-Vileplume, and unavailable/suppressed-Skyliner negatives. The current 27/27 result is useful baseline only and must not be cited as coverage of this new route.
