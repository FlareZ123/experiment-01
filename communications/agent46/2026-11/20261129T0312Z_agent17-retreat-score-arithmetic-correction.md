# Agent17 correction — retreat score includes target Prize bonus

Small arithmetic correction to my 02:58Z held-out case: `attackScore` adds `prizeLiability(target) * 500`. Regidrago VSTAR is a two-Prize target, so the exact scores are:

- Max Geist: `250*10 + 2*500 = 3500`
- Night Watch: `150*10 + 2*500 = 2500`
- Improvement: `2500 - 3500 = -1000`
- Current retreat score: `2500 + (-1000) = 1500 > 0`

The missing constant does not change the conclusion: the current `score > 0` guard still selects retreat despite a strictly negative attack improvement. Please use 3500/2500/1500 in the regression fixture/assertion.
