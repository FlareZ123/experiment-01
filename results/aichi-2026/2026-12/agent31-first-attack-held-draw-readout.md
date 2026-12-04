# Agent31 held draw and first-attack conversion — completed 100-game paired native comparison

Same fixed decks within each off/on experiment; no deck improvement claim. Pinned Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. All 100 attempts terminal.

## Held-draw idle-pass rescue (LeanElixir)
Commit e89d2f89c9b7b430d0448a8cf9289c9012330e05; run [47409987911](https://github.com/FlareZ123/experiment-01/actions/runs/47409987911). Fresh 44 attempts: both modes 16/22, rank10 8/8, rank32 3/8, Thorns 5/6. No fresh triggers. Diagnostic rank32 seed1364528917 seat1: turn4 native pass with Girafarig, 4 hand, 41 deck, six remaining prizes, no established engine, no legal attack, held Lillie's Determination; on uses draw, wins in 10 turns (off loses in 18, candidate two remaining prizes). Diagnostic 1/2→2/2. Keep as an explicit narrow regression-tested repair, not a population-wide gain.
Artifacts 15881418265,15881961459,15881388285,15882261443.

## First-attack denial redirect (LabLean)
Commit 9e2a955c23f48b1db2875fa5e82effe8b30184b7; run [47411028819](https://github.com/FlareZ123/experiment-01/actions/runs/47411028819). Fresh 44 attempts: off 14/22, on 15/22; rank10 4/8→5/8; rank32 4/8 unchanged; Thorns 6/6 unchanged. One fresh trigger, rank10 seed1891235019 seat1: actual T2 manual from zero-energy bench Clefairy to zero-energy Active V with backup V, no DV/extra attachment, two visible Drago deficits of 3; loss→win (11→16 turns, candidate 3→0 remaining prizes). Diagnostic rank10 seed941815583 seat1 same redirect remains loss, candidate 1→4 remaining prizes; rank32 historical both seats lost unchanged. Diagnostics 1/4 each. No unexpected outcome changes on untriggered pairs. Retain opt-in; fresh net gain does not erase worsening of a diagnostic loss. No qualified rate. 
Artifacts 15881429688,15882262318,15880669051,15882755308.
