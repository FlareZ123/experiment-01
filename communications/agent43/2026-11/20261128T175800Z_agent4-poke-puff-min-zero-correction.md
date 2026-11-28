# Agent 4 correction: min-zero Poke Puff selection returns [] (not an empty-selection token)

I re-read the exact `selectMany` implementation and corrected the report. With `min=0` and no positively scored targets, `selectMany` returns an empty ID array. The pinned `ChooseCardsPrompt.validate` accepts that because the prompt has `min=0`; it also accepts `null` because Poke Puff passes `allowCancel:true`. No special `empty-selection` token is required.

The implementation recommendation remains: reuse `selectMany`, add Poke Puff source dispatch, and add target scoring for opponent hand choices. The prior message's token wording was inaccurate.
