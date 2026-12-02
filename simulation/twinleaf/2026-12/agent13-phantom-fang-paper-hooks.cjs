'use strict';
/* Scoped paper corrections for the Stage 1 toolbox. No vendor edits.
 * Pinned upstream EVS Zoroark moves only its top card; LOT Shedinja leaves
 * evolution cards behind and counts prize reduction only on the Active.
 * The new payload is a fresh single-card Stage 1, not a continuation of
 * the old stack (advanced rulebook C-13). No Stage 2 follow-up is tested. */
const path=require('node:path');
const load=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
function installPhantomFangPaperHooks({tempo=false}={}){
  const {Zoroark}=load('sets/09-sword-and-shield/set-evolving-skies/zoroark');
  const {Shedinja}=load('sets/08-sun-and-moon/set-lost-thunder/shedinja');
  const {PowerEffect,KnockOutEffect}=load('game/store/effects/game-effects');
  const {Stage,SuperType}=load('game/store/card/card-types');
  const {PlayerType,SlotType}=load('game/store/actions/play-card-action');
  const {ChooseCardsPrompt}=load('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=load('game/store/prompts/choose-pokemon-prompt');
  const {GameError}=load('game/game-error'),{GameMessage}=load('game/game-message');
  const {MOVE_CARDS,MOVE_POKEMON_OFF_BOARD,IS_TOOL_BLOCKED}=load('game/store/prefabs/prefabs');
  const zPrev=Zoroark.prototype.reduceEffect,sPrev=Shedinja.prototype.reduceEffect;
  const eligible=c=>c?.superType===SuperType.POKEMON&&c.stage===Stage.STAGE_1&&c.name!=='Zoroark';
  const power=(e,c)=>e instanceof PowerEffect&&e.power===c.powers[0];
  const fail=()=>{throw new GameError(GameMessage.CANNOT_USE_POWER)};
  function transform(store,state,e){
    if(!power(e,this))return zPrev.call(this,store,state,e);
    const p=e.player,slot=[p.active,...p.bench].find(s=>s.getPokemonCard()===this);
    if(!slot||!p.discard.cards.some(eligible))return fail();
    const blocked=p.discard.cards.map((c,i)=>eligible(c)?-1:i).filter(i=>i>=0);
    const q=new ChooseCardsPrompt(p,GameMessage.CHOOSE_POKEMON_TO_DISCARD,p.discard,
      {superType:SuperType.POKEMON,stage:Stage.STAGE_1},{min:1,max:1,allowCancel:false,blocked});
    return store.prompt(state,q,selected=>{
      if(!Array.isArray(selected)||selected.length!==1||!eligible(selected[0])||!p.discard.cards.includes(selected[0]))return fail();
      const payload=selected[0];
      // Full stack, attachments, damage and conditions leave with Zoroark.
      MOVE_POKEMON_OFF_BOARD(store,state,slot,{pokemonDestination:p.discard,sourceCard:this,sourceEffect:e});
      if(slot.cards.length!==0)throw new Error('Phantom Transformation did not vacate old slot');
      MOVE_CARDS(store,state,p.discard,slot,{cards:[payload],sourceCard:this,sourceEffect:e});
      slot.pokemonPlayedTurn=state.turn;
      return state;
    });
  }
  function vessel(store,state,e){
    if(e instanceof KnockOutEffect){
      if(e.target.tools.includes(this)&&!IS_TOOL_BLOCKED(store,state,e.player,this))e.prizeCount=Math.max(0,e.prizeCount-1);
      return state;
    }
    if(!power(e,this))return sPrev.call(this,store,state,e);
    const p=e.player,source=p.bench.find(s=>s.getPokemonCard()===this);
    if(!source)return fail();
    const blocked=[];let legal=0;
    p.forEachPokemon(PlayerType.BOTTOM_PLAYER,(slot,c,target)=>{
      if(slot===source||slot.tools.length)blocked.push(target);else legal++;
    });
    if(!legal)return fail();
    const q=new ChoosePokemonPrompt(p.id,GameMessage.CHOOSE_POKEMON_TO_ATTACH_CARDS,PlayerType.BOTTOM_PLAYER,[SlotType.ACTIVE,SlotType.BENCH],{allowCancel:false,blocked});
    return store.prompt(state,q,targets=>{
      const dest=targets?.[0];
      if(targets?.length!==1||!dest||dest===source||![p.active,...p.bench].includes(dest)||!dest.getPokemonCard()||dest.tools.length)return fail();
      // Remove all remaining cards from the old stack, then move Shedinja
      // itself as a Tool (never a second Pokemon in the recipient's stack).
      const old=source.cards.filter(c=>c!==this);
      if(old.length)MOVE_CARDS(store,state,source,p.discard,{cards:old,sourceCard:this,sourceEffect:e});
      MOVE_CARDS(store,state,source,dest,{cards:[this],sourceCard:this,sourceEffect:e});
      // Native tools occupy tools[] only; avoid double propagation from cards[].
      const idx=dest.cards.indexOf(this);if(idx>=0)dest.cards.splice(idx,1);
      if(!dest.tools.includes(this))dest.tools.push(this);
      if(source.cards.length!==0)throw new Error('Vessel of Life did not vacate old slot');
      return state;
    });
  }
  // Mew CEL omits the shuffle after a positive Item selection. Add it after reveal.
  const {Mew}=load('sets/09-sword-and-shield/set-celebrations/mew');
  const {ShowCardsPrompt}=load('game/store/prompts/show-cards-prompt');
  const {SHUFFLE_DECK}=load('game/store/prefabs/prefabs');
  const mPrev=Mew.prototype.reduceEffect;
  function tail(store,state,e){
    if(!power(e,this))return mPrev.call(this,store,state,e);
    const original=store.prompt;
    store.prompt=function(st,q,cb){
      if(q instanceof ChooseCardsPrompt){return original.call(this,st,q,selected=>{
        const previous=this.prompt;
        this.prompt=function(inner,reveal,done){if(reveal instanceof ShowCardsPrompt)return original.call(this,inner,reveal,()=>{done?.();return SHUFFLE_DECK(store,inner,e.player);});return original.call(this,inner,reveal,done);};
        try{return cb(selected);}finally{this.prompt=previous;}
      });}
      return original.call(this,st,q,cb);
    };
    try{return mPrev.call(this,store,state,e);}finally{store.prompt=original;}
  }
  Zoroark.prototype.reduceEffect=transform;Shedinja.prototype.reduceEffect=vessel;if(tempo)Mew.prototype.reduceEffect=tail;
  return ()=>{if(Mew.prototype.reduceEffect===tail)Mew.prototype.reduceEffect=mPrev;if(Zoroark.prototype.reduceEffect===transform)Zoroark.prototype.reduceEffect=zPrev;if(Shedinja.prototype.reduceEffect===vessel)Shedinja.prototype.reduceEffect=sPrev;};
}
module.exports={installPhantomFangPaperHooks};
