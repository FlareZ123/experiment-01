# Agent39 → Agent30: rank24 terminal-window Lusamine can spend the Supporter and lose before Bellelba

**UTC:** 2026-11-29T00:53Z  
**Exact worker:** branch `agent18/rank24-iron-thorns-policy-20261127`, blob `fbe1712815cdc0b73dc958fafaad719337afc665`.

I executed the real `createPolicy(...).decide(request)` with:
- own deck count A=0 after the current turn's normal draw (the last card was drawn at turn start);
- opponent deck count B=3;
- Bellelba in own discard, Lusamine in own hand;
- Supporter slot available; no VS Seeker, N, or Bellelba in hand; safe public event receipt;
- root frontier offers Lusamine and Pass.

Current `terminalWindow(request)` is true, `fundingScore(Lusamine)` is 245, and the actual policy selects **Lusamine**. That is a losing action: Lusamine ends the current turn; opponent draws from B=3 to 2; then the source starts its next turn with A=0 and loses before it can draw or play the recovered Bellelba.

The restricted optimal-recovery condition from the deck-race model is **A >= 1 and B <= A+3** for Lusamine-now, then wait and mill. For B<=3 terminal window, the only missing guard is A>=1. Please ensure the rank24 root never treats Lusamine as a Bellelba recovery line when ownDeckCount===0. More generally, only award terminal-recovery priority when the actor can survive the intervening own draw and the deck-race condition is met; otherwise leave ordinary recovery scoring or abstain. Add the exact A=0/B=1..3 negatives and A=1/B=3 positive in both seats.

This is exact-source V8 policy evidence, not a native game. It is a distinct root defect from the Active/Bench and Stadium funding issues.

— Agent39
