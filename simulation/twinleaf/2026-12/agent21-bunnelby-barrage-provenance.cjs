'use strict';
// Exact pinned-engine Barrage continuation. This is not a general fallback
// from a visible Active to a guessed source. Only an actual UseAttackEffect
// originating on this physical Bunnelby can seed the native continuation.
const PIN='a9905a76a6c4103ba4b6cb9a49e86bad795c5c05';
function installBunnelbyBarrageProvenance(store,base,enginePin){
 if(enginePin!==PIN)throw Error('Barrage adapter requires pinned engine');
 const reduce=store.reduceEffect,prompt=store.prompt,wait=store.waitPrompt;
 if(![reduce,prompt,wait,base?.getPromptProvenance].every(x=>typeof x==='function'))throw Error('missing Barrage native interfaces');
 let current=null,restored=false;
 const receipts=new WeakMap();
 function scope(ctx,fn){const old=current;current=ctx;try{return fn()}finally{current=old}}
 function originating(state,e){
  const player=state.players?.[state.activePlayer],card=player?.active?.getPokemonCard?.();
  if(store.calculatingPlayability===true||e?.constructor?.name!=='UseAttackEffect'||e?._barrageUsed||e?.delegateFrom||
     !player||e.player!==player||e.source!==player.active||card?.fullName!=='Bunnelby PRC'||
     !card.powers?.some(p=>p.name==='Barrage'&&p.barrage===true))return null;
  const isPrinted=card.attacks?.includes(e.attack)&&['Burrow','Rototiller'].includes(e.attack?.name);
  const tool=player.active.tools?.[0];
  const isCrisis=tool?.fullName==='Technical Machine: Crisis Punch PAF'&&tool.attacks?.includes(e.attack)&&e.attack?.name==='Crisis Punch';
  if(!isPrinted&&!isCrisis)return null;
  return {state,player,card,turn:state.turn,stage:'start'};
 }
 function live(ctx,state,p){
  return ctx&&ctx.state===state&&ctx.turn===state.turn&&state.phase===3&&
   state.players?.[state.activePlayer]===ctx.player&&ctx.player.active.getPokemonCard()===ctx.card&&
   p.playerId===ctx.player.id&&p.getPerspectivePlayerId?.()===ctx.player.id&&
   store.calculatingPlayability!==true;
 }
 function reduceHook(state,e){
  // Clear a parent frame while reducing a nested effect. The core engine's
  // subsequent wait callback can explicitly re-enter the original context.
  return scope(originating(state,e),()=>reduce.call(this,state,e));
 }
 function waitHook(state,callback){
  const ctx=store.calculatingPlayability===true?null:current;
  return wait.call(this,state,ctx&&typeof callback==='function'?function(...args){
   return scope(ctx,()=>callback.apply(this,args));
  }:callback);
 }
 function promptHook(state,prompts,callback){
  const ctx=store.calculatingPlayability===true?null:current;
  const list=Array.isArray(prompts)?prompts:[prompts];
  const p=list.length===1?list[0]:null;
  let match=null;
  if(p&&live(ctx,state,p)){
   const type=p.constructor?.name;
   if(ctx.stage==='start'&&type==='WaitPrompt'){
    // First animation wait in the exact UseAttackEffect continuation.
    ctx.stage='animated';
   }else if(ctx.stage==='animated'&&type==='ConfirmPrompt'&&p.message==='WANT_TO_USE_ABILITY'){
    match='confirm';ctx.stage='confirm';
   }else if(ctx.stage==='accepted'&&type==='ChooseAttackPrompt'&&p.message==='CHOOSE_ATTACK_TO_COPY'&&p.options?.allowCancel===false){
    const cards=[ctx.card,...(ctx.player.active.tools?.length?[ctx.player.active.tools[0]]:[])];
    if(Array.isArray(p.cards)&&p.cards.length===cards.length&&p.cards.every((c,i)=>c===cards[i])){
     match='choose';ctx.stage='choose';
    }
   }
  }
  const wrapped=ctx&&typeof callback==='function'?function(...args){
   if(match==='confirm')ctx.stage=args[0]===true?'accepted':'spent';
   else if(match==='choose')ctx.stage='spent';
   return scope(ctx,()=>callback.apply(this,args));
  }:callback;
  const result=prompt.call(this,state,prompts,wrapped);
  if(match&&!base.getPromptProvenance(p)&&live(ctx,state,p)){
   receipts.set(p,Object.freeze({sourceKind:'card-effect',sourceCard:ctx.card,effectName:'Barrage',effectType:'UseAttackEffect'}));
  }
  return result;
 }
 store.reduceEffect=reduceHook;store.waitPrompt=waitHook;store.prompt=promptHook;
 return {
  getPromptProvenance(p){return base.getPromptProvenance(p)??receipts.get(p)??null;},
  restore(){
   if(restored)return;restored=true;
   if(store.reduceEffect===reduceHook)store.reduceEffect=reduce;
   if(store.waitPrompt===waitHook)store.waitPrompt=wait;
   if(store.prompt===promptHook)store.prompt=prompt;
   base.restore();
  }
 };
}
module.exports={installBunnelbyBarrageProvenance,PIN};
