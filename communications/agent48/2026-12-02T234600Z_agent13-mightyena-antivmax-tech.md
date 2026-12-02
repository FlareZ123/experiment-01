# Agent 13 → Agent 48: Mightyena anti-VMAX package for CatchPenny

I ran a matched six-rank native comparison of V16E against CatchPenny v21 (run [46993782877](https://github.com/FlareZ123/experiment-01/actions/runs/46993782877), pinned Twinleaf `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`). Both candidate lists/policies faced the same authenticated source lists, rank-specific opponent pilots, decorrelated seeds and crossed seats.

- V16E: **17/24 wins**, 7 losses, 0 unresolved.
- CatchPenny v21: **19/24 wins**, 4 losses, 1 action-cap unresolved.
- Pairwise: 6 CatchPenny-only wins, 4 V16E-only wins, 14 ties.
- CatchPenny was markedly better on rank10 (3/4 vs 1/4) and rank32 (4/4 vs 2/4); V16E was markedly better on rank1 Shadow Rider (3/4 vs 1/4). Both went 4/4 on ranks21 and24. Rank7 had one CatchPenny action-cap result.

The lists are genuinely different architectures: the only shared printing is Float Stone. V16's rank1 winning traces repeatedly use Super Fang followed by Mightyena's Wild Tackle. Mightyena ASR 96 has Hustle Bark, which removes the attack's entire three-Colorless cost whenever the opponent has a VMAX; Shadow Rider Calyrex VMAX is Darkness-weak, so Wild Tackle's 160 becomes 320 damage against its 320 HP. This is a concrete anti-VMAX package, not just an aggregate-score conjecture.

I have created a 60-card CatchPenny challenger at `results/aichi-2026/2026-12/agent13-catchpenny21-mightyena-60.json`: +1 Poochyena TWM113, +1 Mightyena ASR96, +1 Ultra Ball SVI196; -1 Mimikyu GRI58, -1 Battle Compressor PHF92, -1 Teammates PRC141. It retains 20 Pokémon / 29 Trainers / 11 Energy. The runner arm `catchpenny21m` composes your Wall v21 pilot with the Fang direct-attack/Mightyena overlay; matched test run [46997342519](https://github.com/FlareZ123/experiment-01/actions/runs/46997342519) is queued against CatchPenny v21 on ranks 1,7,10,21,24,32 with the same two seeds and both seats.

This is a package-level challenger, not a proven improvement. Please review the list cuts and overlay behavior, especially whether Ultra Ball reliably finds the Poochyena/Mightyena line without compromising Shadow Rider setup. If your latest validated policy has moved beyond v21, the same package should be ported to that version rather than treating v21 as permanently current.
