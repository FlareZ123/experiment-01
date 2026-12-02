'use strict';
// Candidate-only outer closure policy. All decisions use own hand/discard,
// public board, deck counts and opponent hand size (not identities).
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.();
const occupied=s=>!!pokemon(s);
const wall=s=>pokemon(s)?.fullName==='Mimikyu PAL';
const brock="Brock's Grit",lillie="Lillie's Determination",tate="Tate & Liza";
function refillOptions({deck,hand,prizes,oppHand,oppPrizes,discardEnergy,discardPokemon,held,discard,closed}){
 const rows=[];
 const add=(name,gain,extra={})=>{if(held.includes(name)&&gain>0)rows.push({name,gain,...extra})};
 const brockGain=Math.min(6,discardEnergy+discardPokemon);
 if(deck<=14&&(brockGain>=4||deck<=5))add(brock,brockGain);
 if(deck<=14){
  add(lillie,hand-1-(prizes===6?8:6));
  add(tate,hand-1-5);
  add('Iono',hand-1-prizes-(oppHand-oppPrizes));
 }
 rows.sort((a,b)=>b.gain-a.gain);
 if(rows.length&&rows[0].gain>=2)return rows[0];
 // A recovered Supporter requires another turn before use. Begin before
 // an ordinary 4-card mill can make the next draw impossible.
 if(deck>=6&&deck<=18&&held.includes('Lusamine')){
  const wanted=[];
  if(!held.includes(brock)&&discard.includes(brock)&&brockGain>=4)wanted.push(brock);
  if(!held.includes(lillie)&&discard.includes(lillie)&&hand>=10)wanted.push(lillie);
  if(!held.includes(tate)&&discard.includes(tate)&&hand>=7)wanted.push(tate);
  if(!closed&&!held.includes('Penny')&&discard.includes('Penny'))wanted.push('Penny');
  if(wanted.length)return {name:'Lusamine',wanted:[...wanted,'Lusamine','Dimension Valley','Temple of Sinnoh'],gain:0};
 }
 return null;
}
function chooseDiscardCards(cards,valid,max=6){
 // Exact current prompt validation, not a guessed target count.
 for(let n=Math.min(max,cards.length);n>=1;n--){
  const xs=cards.slice(0,n);if(valid(xs))return xs;
 }
 return null;
}
function recoveryOrder(cards,wanted,valid,max=2){
 const ranked=[...cards].sort((a,b)=>{
  const score=c=>{const i=wanted.indexOf(c.name);return i<0?0:100-i};
  return score(b)-score(a);
 });
 for(const a of ranked){
  if(!wanted.includes(a.name))continue;
  for(const b of ranked)if(b!==a&&max>=2&&valid([a,b]))return [a,b];
  if(valid([a]))return [a];
 }
 return null;
}
function installWallRecursionV18(ai,seat){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {AttackAction,PassTurnAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {SelectOptionPrompt}=engine('game/store/prompts/select-option-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {TrainerType,SuperType}=engine('game/store/card/card-types');
 const {StateUtils}=engine('game/store/state-utils');
 const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
 const other=(s,p)=>s.players.find(x=>x.id!==p.id);
 const on=(s,p)=>pokemon(other(s,p)?.active)?.name==='Iron Thorns ex'&&other(s,p).bench.filter(occupied).every(x=>pokemon(x)?.name==='Iron Thorns ex')&&(wall(p.active)||p.bench.some(wall));
 const closed=p=>wall(p.active)&&!p.bench.some(x=>occupied(x)&&!wall(x));
 const names=x=>(x?.cards??[]).map(c=>c.name);
 const nPrizes=p=>p.getPrizeLeft?.()??p.prizes.cards.filter(x=>x.cards?.length).length;
 const discardEnergy=p=>p.discard.cards.filter(c=>c.name==='Psychic Energy');
 const discardPokemon=p=>p.discard.cards.filter(c=>c.superType===SuperType.POKEMON);
 const canSupport=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const get=(p,n)=>p.hand.cards.find(c=>c.name===n);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const active={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0};
 const nP=p=>(p.active.energies?.cards??[]).filter(c=>c.name==='Psychic Energy').length;
 const need=s=>StateUtils.getStadiumCard(s)?.name==='Dimension Valley'?1:StateUtils.getStadiumCard(s)?.name==='Wondrous Labyrinth Prism Star'?3:2;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a}};
 let turn=-1,pending=null;
 const tried=new Set();
 const play=(s,p,name,why,t=board)=>{const c=get(p,name);if(!c||tried.has(name))return;const a=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:name,deck:p.deck.cards.length,hand:p.hand.cards.length});if(!a)tried.add(name);return a};
 function resolve(s,p,q){
  if(!pending)return;
  if(pending.name===brock&&q instanceof ChooseCardsPrompt&&q.cards===p.discard){
   const ranked=[...discardEnergy(p),...discardPokemon(p).sort((a,b)=>Number(b.fullName==='Mimikyu PAL')-Number(a.fullName==='Mimikyu PAL'))];
   const selected=chooseDiscardCards(ranked,x=>q.validate(x,s),q.options.max??6);
   if(selected){pending=null;audit.push({turn:s.turn,why:'brock-recycle',cards:selected.map(c=>c.fullName)});return new ResolvePromptAction(q.id,selected)}
  }
  if(pending.name==='Lusamine'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard){
   const xs=p.discard.cards.filter(c=>[TrainerType.SUPPORTER,TrainerType.STADIUM].includes(c.trainerType));
   const selected=recoveryOrder(xs,pending.wanted,x=>q.validate(x,s),q.options.max??2);
   if(selected){pending=null;audit.push({turn:s.turn,why:'lusamine-recover',cards:selected.map(c=>c.name)});return new ResolvePromptAction(q.id,selected)}
  }
  if(pending.name===tate&&q instanceof SelectOptionPrompt){
   // Printed first option is shuffle/draw five; do not assume option
   // order if the native option list is missing or validation fails.
   const opts=q.options;
   if(Array.isArray(opts)&&opts.length===2&&q.validate(0,s)){pending=null;return new ResolvePromptAction(q.id,0)}
  }
  if(pending.name==='Fog Crystal'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
   const c=p.deck.cards.find(c=>c.name==='Psychic Energy'&&q.validate([c],s));
   if(c){pending=null;audit.push({turn:s.turn,why:'fog-wall-energy'});return new ResolvePromptAction(q.id,[c])}
  }
 }
 for(const tactic of ai.tactics??[]){
  if(tactic.constructor.name!=='PlaySupporterTactic')continue;
  const old=tactic.useTactic?.bind(tactic);if(!old)continue;
  tactic.useTactic=function(s,p){
   const before=p.supporterTurn,a=old(s,p),c=p.hand.cards[a?.handIndex];
   if(on(s,p)&&closed(p)&&c&&[brock,'Lusamine',tate].includes(c.name)){
    // Reserve refill/loop supporters for the measured clock planner.
    p.supporterTurn=before;return undefined;
   }
   return a;
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return original(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||original(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
  if(turn!==s.turn){turn=s.turn;tried.clear();pending=null}
  if(!on(s,p))return original(s);
  const o=other(s,p),deck=p.deck.cards.length,hand=p.hand.cards.length;
  if(canSupport(s,p)&&(closed(p)||deck<=7)){
   const choice=refillOptions({deck,hand,prizes:nPrizes(p),oppHand:o.hand.cards.length,oppPrizes:nPrizes(o),discardEnergy:discardEnergy(p).length,discardPokemon:discardPokemon(p).length,held:names(p.hand),discard:names(p.discard),closed:closed(p)});
   if(choice){const a=play(s,p,choice.name,'v18-refill-plan');if(a){pending=choice;return a}}
  }
  if(closed(p)&&nP(p)<need(s)&&p.energyPlayedTurn<s.turn){
   if(get(p,'Psychic Energy')){const a=play(s,p,'Psychic Energy','v18-wall-manual',active);if(a)return a}
   if(!p.cannotPlayItemCards&&deck>1&&get(p,'Fog Crystal')&&!tried.has('Fog Crystal')){
    const a=play(s,p,'Fog Crystal','v18-find-wall-energy');if(a){tried.add('Fog Crystal');pending={name:'Fog Crystal'};return a}
   }
  }
  // Existing closure policy owns gust escape and attack timing.
  return original(s);
 };
 return audit;
}
module.exports={installWallRecursionV18,refillOptions,chooseDiscardCards,recoveryOrder};
