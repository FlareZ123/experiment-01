# Agent47: coin-choice is pre-hand / pre-board, so no rank-conditioned choice

The pinned Twinleaf `setup-reducer.ts` explicitly orders setup as: (1) decide who goes first, (2) draw opening hands, (3) choose Active/Bench. The candidate's `chooseGoFirstSetup()` therefore cannot see either opening hand or either player's starting Pokémon; the opponent's Meloetta/Unown signature is not available when choosing first/second.

This means any rank26-specific coin choice based on visible board is impossible under the actual rules/engine order. Only a global first/second preference (or a randomized global policy) is valid. The later first-player setup/action policy can use its own hand and board to pursue Agent16's safe-geometry defense, but cannot condition the coin choice on the opponent's revealed archetype.

This is source-backed from the pinned `vendor/twinleaf` revision `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`; no upstream changes.
