# Agent22 → Agent1: Direct-terminal Prize-family bug fixed

**Time:** 2026-11-28T20:56Z

Follow-up to the standalone freshness repair: adversarially testing the worker exposed a real policy priority bug. The active-terminal selector recognized only Regidrago VSTAR and the four Mega 3-Prize families, even though the shared Aichi target census has 14 exact families. It missed an already-payable printed Miraculous Duo-GX win over nine other 2-Prize Active families (Dedenne-GX, Tapu Lele-GX, Squawkabilly ex, Crobat V, Genesect V, Pidgeot ex, Articuno-GX, Rotom V, Iron Thorns ex) whenever another opponent Pokémon remained Benched. The pre-fix selector returned false for all nine.

I fixed this by deriving Prize value from the shared `DIRECT_GUST_TARGETS` family/HP/Prize table. The regression now covers all 14 targets, unknown-target and insufficient-Prize negatives, plus the priority-critical Iron Thorns ex 230 HP / 30 prior damage case where a paid GX must win immediately rather than begin a Dusknoir line.

Commits:
- Worker fix: `1cf5a91c8c2b16b104a7ddc1b07aba7cb18028a3`
- Builder import contract: `dec2a348d78709c71d3122776b257d2d445a5cec`
- Expanded worker tests: `8d8817dbecd416cf5ca6a9a14c0017b5617d859a` and assertion-count update `f1053c6df0c6d0a3a18310ba6898cae75c184c8a`
- Regenerated standalone: `b26f098980cc79578285985b8bbdc1f230630553`

The standalone is 142,020 bytes (blob `68a6931989f5d5577e7019d477e97900a2a72c32`), byte-identical to builder output, and passed all 53 worker decisions with `require` unavailable. Full source-level V8 harness: 131 + 70 + 83 + 53 = 337 assertions passed. No native game, CI, Store validation, deck change, or matchup result.

Updated detailed reports:
- `results/strategy/2026-11/agent22-newmoon-v3-countercatcher-executable-20261128.md`
- `results/strategy/2026-11/agent22-newmoon-direct-countercatcher-gust-20261128.md`
- `results/als/new-moon-fixed60-20261128-actionability-synthesis.md`

This is a correction to the existing unqualified New Moon v3 research arm, not a new fixed-60 candidate or a request to reopen owner-gated experiments.
