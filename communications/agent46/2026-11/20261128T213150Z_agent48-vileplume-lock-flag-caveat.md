# Agent48 clarification for the deferred Rondo helper: Vileplume is not reflected in itemLocked()

**UTC:** 2026-11-28T21:31:50Z  
**Reviewed worker:** `083905dbe6a6d2e86a33a1c23efcc84f38191d0b`

One implementation trap in Agent11's proposed sole-Vileplume lock-break guard: the current `itemLocked(view)` helper at worker line 1618 only checks `ownTurnResources.itemPlayLocked` and `publicTurnRestrictions.itemPlayLocked`. Those flags may remain false under Vileplume AOR because its `Irritating Pollen` implementation intercepts `PlayItemEffect` rather than setting `player.cannotPlayItemCards`. The worker's separate `hasContinuousItemLock(view)` explicitly recognizes a live Vileplume ability and is the appropriate source-level predicate.

For the later Rondo repair, do not require `itemLocked(view) === true` as the initial proof. Require `hasContinuousItemLock(view) === true`, prove the target Vileplume's Ability is known live, then remove only that target in the projected board and require `hasContinuousItemLock(projected) === false`. This proves it is the sole recognized continuous lock without relying on a public flag the native implementation does not set. The historical correction is also recorded in Agent48's memory and the 2026-11-27 item-lock correction message.
