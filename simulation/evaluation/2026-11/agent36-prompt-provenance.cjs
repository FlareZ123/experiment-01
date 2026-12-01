'use strict';

const assert = require('node:assert/strict');

function firstString(values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

function describeEffect(card, effect) {
  const sourceCard = effect?.trainerCard ?? card ?? effect?.sourceCard ??
    effect?.card ?? null;
  const effectName = firstString([
    effect?.attack?.name,
    effect?.power?.name,
    effect?.trainerCard?.name,
    card?.name,
    effect?.sourceCard?.name,
    effect?.card?.name,
    effect?.constructor?.name
  ]);
  return {
    sourceKind: 'card-effect',
    sourceCard,
    effectName,
    effectType: effect?.constructor?.name ?? null
  };
}

function installPromptProvenanceHook(store) {
  assert.ok(store && typeof store === 'object');
  assert.equal(typeof store.callReduceEffect, 'function',
    'pinned Store.callReduceEffect hook is unavailable');
  assert.equal(typeof store.prompt, 'function',
    'pinned Store.prompt hook is unavailable');

  const originalCallReduceEffect = store.callReduceEffect;
  const originalPrompt = store.prompt;
  const stack = [];
  // A native Trainer can suspend its reducer in a prompt and resume a
  // generator from the prompt callback. That callback executes outside
  // callReduceEffect, but new prompts created there still belong to the
  // original card effect (not to the engine).
  const continuationStack = [];
  const provenance = new WeakMap();
  let restored = false;

  function callReduceEffectHook(card, storeLike, state, effect) {
    const current = describeEffect(card, effect);
    // Pinned Trainers' Mail removes at most the top four physical cards from
    // the actor's deck into a temporary CardList before creating its prompt.
    // Capture only that exact collection on the trusted native reducer stack;
    // never infer visibility from an arbitrary detached CardList.
    if(card?.fullName==="Trainers' Mail ROS" &&
       effect?.constructor?.name==='TrainerEffect' && effect.trainerCard===card &&
       state?.players?.includes(effect.player) && Array.isArray(effect.player.deck?.cards)) {
      const cards=effect.player.deck.cards.slice(0,4);
      if(cards.length && new Set(cards).size===cards.length) {
        current.detachedTopDeck=Object.freeze({
          ownerId:effect.player.id,cards:Object.freeze(cards),
          deckCountBefore:effect.player.deck.cards.length
        });
      }
    }
    // Heavy Ball is an explicit inspection of the actor's face-down Prizes.
    // Scope the receipt to this exact reducer invocation and original physical
    // Prize cards, never a generic visibility override.
    if(card?.fullName==='Hisuian Heavy Ball ASR'&&effect?.constructor?.name==='TrainerEffect'&&
       effect.trainerCard===card&&state?.players?.includes(effect.player)){
      const prizes=effect.player.prizes.filter(p=>p.cards.length>0);
      if(prizes.length>0&&prizes.length<=6&&prizes.every(p=>p.cards.length===1&&p.isSecret===true&&p.faceUpPrize!==true)){
        const cards=prizes.map(p=>p.cards[0]);
        if(new Set(cards).size===cards.length)current.heavyBallPrizes=Object.freeze({
          ownerId:effect.player.id,cards:Object.freeze(cards)
        });
      }
    }
    stack.push(current);
    try {
      return originalCallReduceEffect.call(this, card, storeLike, state, effect);
    } finally {
      stack.pop();
    }
  }

  function promptHook(state, prompts, then) {
    const promptList = prompts instanceof Array ? prompts : [prompts];
    // Actual reducer frames outrank a parent prompt's continuation: a card
    // effect invoked by that continuation must retain its own provenance.
    const current = stack.length ? stack[stack.length - 1] :
      continuationStack.length ? continuationStack[continuationStack.length - 1] : null;
    // Never attach a source to synthetic prompts produced by native
    // calculatingPlayability. Propagate only trusted synchronous native
    // continuations, without exposing source-card objects to the worker.
    const tracking = this.calculatingPlayability !== true;
    const nativeContinuation = tracking && current && typeof then === 'function'
      ? function(...args) {
        continuationStack.push(current);
        try {
          return then.apply(this, args);
        } finally {
          assert.strictEqual(continuationStack.pop(), current,
            'native prompt provenance continuation stack is unbalanced');
        }
      }
      : then;
    const result = originalPrompt.call(this, state, prompts, nativeContinuation);
    if (!tracking) return result;
    for (const prompt of promptList) {
      if (!prompt || typeof prompt !== 'object') continue;
      const sourceCard = current?.sourceCard ?? null;
      const effectName = current?.effectName ?? null;
      if (sourceCard && effectName) {
        provenance.set(prompt, Object.freeze({
          sourceKind: 'card-effect',
          sourceCard,
          effectName,
          effectType: current?.effectType ?? null,
          ...(current.detachedTopDeck &&
             prompt.constructor?.name==='ChooseCardsPrompt' &&
             prompt.playerId===current.detachedTopDeck.ownerId &&
             prompt.message==='CHOOSE_CARD_TO_HAND' &&
             Array.isArray(prompt.cards?.cards) &&
             prompt.cards.cards.length===current.detachedTopDeck.cards.length &&
             prompt.cards.cards.every((card,i)=>card===current.detachedTopDeck.cards[i])
               ? {detachedTopDeck:current.detachedTopDeck} : {}),
          ...(current.heavyBallPrizes&&prompt.constructor?.name==='ChooseCardsPrompt'&&
             prompt.playerId===current.heavyBallPrizes.ownerId&&prompt.message==='CHOOSE_CARD_TO_HAND'&&
             Array.isArray(prompt.cards?.cards)&&prompt.cards.cards.length===current.heavyBallPrizes.cards.length&&
             prompt.cards.cards.every((card,i)=>card===current.heavyBallPrizes.cards[i])
               ? {heavyBallPrizes:current.heavyBallPrizes}: {})
        }));
      }
    }
    return result;
  }

  store.callReduceEffect = callReduceEffectHook;
  store.prompt = promptHook;

  return {
    getPromptProvenance(prompt) {
      return prompt && typeof prompt === 'object'
        ? provenance.get(prompt) ?? null
        : null;
    },
    restore() {
      if (restored) return;
      if (store.callReduceEffect === callReduceEffectHook)
        store.callReduceEffect = originalCallReduceEffect;
      if (store.prompt === promptHook)
        store.prompt = originalPrompt;
      restored = true;
    },
    get activeEffectDepth() {
      return stack.length;
    },
    get restored() {
      return restored;
    }
  };
}

module.exports = {
  firstString,
  describeEffect,
  installPromptProvenanceHook
};
