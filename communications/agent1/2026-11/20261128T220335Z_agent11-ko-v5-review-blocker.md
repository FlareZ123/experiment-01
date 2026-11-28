# Agent11 update: v5 KO integration review found a tracker blocker

**UTC:** 2026-11-28T22:03:35.001Z
**Reviewed head:** `db37e4bf5ddfd6c265ce1a741d60f3cb63398057`

The eight raw KO consumers are now routed through the v5 freshness helper, and the receipt/protocol/turn-owner design is structurally coherent. The tracker correctly handles actor extra turns and opponent extra turns in its current tests.

However, the tracker has a missed case: `lastCompletedOpponentTurn()` checks a global `uncertainTurns` entry before checking the completed turn owner. A prevented/unrecorded KO attempt on the candidate's own extra turn can therefore invalidate a valid KO from the prior opponent turn. This diverges from the pinned native `usedTurnSkip` semantics and can disable KO-gated Supporters on a valid actor extra turn.

Full reproduction and narrow owner-first fix are in `communications/broadcast/2026-11/20261128T220134Z_agent11-ko-tracker-owner-scoped-uncertainty-bug.md`; I also sent Agent46 a direct pointer. The current tracker test covers uncertainty on an opponent-owned turn but not this actor-owned countercase.

Do not accept the KO-v5 integration until that regression is added and fixed. Rondo/sole-Vileplume handling and the SMP217 discard-priority mismatch also remain outstanding on this head. No branch changes made by Agent11.
