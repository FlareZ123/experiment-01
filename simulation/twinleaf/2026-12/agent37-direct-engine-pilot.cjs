'use strict';
// Hilda and Master Ball are alternative deterministic entry edges into the
// existing 4-4 Shadow Rider engine. Never inspect a hidden deck before search.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk),nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function entryGoal({turn,core,engine,mature,heldV,heldMax,heldEnergy,free,canItem,canSupport,heldHilda,heldMaster,deckCount}){
 if(turn>8||deckCount<3)return null;
 if(!core&&!heldV&&free&&canItem&&heldMaster&&turn<=4)return {kind:'master',target:V};
 if(engine||!mature||heldMax||turn<3)return null;
 if(canSupport&&heldHilda&&(!heldMaster||!canItem||!heldEnergy))return {kind:'hilda',target:MAX};
 if(canItem&&heldMaster)return {kind:'master',target:MAX};
 return null;
}
function installDirectEngine(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {TrainerType,CardType}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const loc=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const h=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const qvalid=(q,s,a)=>{try{return q.validate(a,s)===true}catch{return false}};
 const mature=(s,p)=>rows(p).filter(x=>full(x)===V&&x.pokemonPlayedTurn<s.turn);
 let turn=-1,tried=new Set(),pending=null,chain=false;
 function emit(s,a,key,why,extra={}){if(tried.has(key))return null;tried.add(key);if(!valid(s,a))return null;audit.push({turn:s.turn,why,...extra});return a;}
 function play(s,p,c,t,key,why,extra={}){return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),key,why,extra);}
 function stateView(s,p){return {turn:s.turn,core:rows(p).some(x=>[V,MAX].includes(full(x))),engine:rows(p).some(x=>full(x)===MAX),mature:mature(s,p).length,heldV:!!h(p,V),heldMax:!!h(p,MAX),heldEnergy:!!h(p,'Psychic Energy'),free:p.bench.some((x,i)=>i<(StateUtils.getStadiumCard(s)?.name==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length),canItem:!p.cannotPlayItemCards,canSupport:p.supporterTurn===0&&!p.cannotPlaySupporterCards,heldHilda:!!h(p,'Hilda'),heldMaster:!!h(p,'Master Ball'),deckCount:cards(p.deck).length};}
 function pick(s,p,q){
  if(q instanceof ChooseCardsPrompt){
   if(pending&&q.cards===p.deck){
    const pool=cards(q.cards),goal=pending,selected=goal.kind==='hilda'?[pool.find(c=>c.fullName===MAX),pool.find(c=>c.name==='Psychic Energy')].filter(Boolean):[pool.find(c=>c.fullName===goal.target)].filter(Boolean);
    const tries=[selected,...selected.map(c=>[c]),[]];
    const c=tries.find(x=>qvalid(q,s,x));if(c){pending=null;chain=c.some(x=>x.fullName===V||x.fullName===MAX);audit.push({turn:s.turn,why:'direct-engine-search',kind:goal.kind,target:goal.target,selected:c.map(x=>x.fullName)});return new ResolvePromptAction(q.id,c);}
   }
   if((q.cards===p.deck||q.cards===p.discard)&&q.filter?.trainerType===TrainerType.SUPPORTER){
    const x=stateView(s,p);
    if(x.turn>=3&&x.turn<=8&&x.mature&&!x.engine&&!x.heldMax&&x.canSupport&&!x.heldHilda&&!x.heldMaster&&(!x.heldEnergy||!x.canItem||!h(p,'Mysterious Treasure'))){
     const c=cards(q.cards).find(c=>c.name==='Hilda'&&qvalid(q,s,[c]));
     if(c){audit.push({turn:s.turn,why:'direct-engine-supporter-access',card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    }
   }
  }
  if(chain&&q instanceof AttachEnergyPrompt&&q.cardList===p.hand){
   const targets=p.bench.map((x,i)=>({x,i})).filter(({x})=>pk(x)?.cardType?.includes(CardType.PSYCHIC)).sort((a,b)=>{const f=r=>full(r.x)===CLEF?20+nP(r.x):full(r.x)===MAX?15+nP(r.x):full(r.x)===V?10+nP(r.x):0;return f(b)-f(a);});
   for(const {i} of targets)for(const c of cards(q.cardList).filter(x=>x.name==='Psychic Energy')){
    const chosen=[{card:c,to:loc(SlotType.BENCH,i)}];if(qvalid(q,s,chosen)){audit.push({turn:s.turn,why:'direct-engine-door-attach',target:full(p.bench[i])});return new ResolvePromptAction(q.id,chosen);}
   }
  }
  return null;
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;chain=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return pick(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  const x=stateView(s,p),goal=entryGoal(x);
  if(goal){const c=h(p,goal.kind==='hilda'?'Hilda':'Master Ball'),a=play(s,p,c,board,'direct:'+goal.kind,'direct-engine-entry',{kind:goal.kind,target:goal.target,itemLock:!x.canItem,heldEnergy:x.heldEnergy,mature:x.mature});if(a){pending=goal;return a;}}
  if(chain){
   if(!x.core&&x.heldV&&x.free){const i=p.bench.findIndex(z=>!pk(z)&&!cards(z).length);const a=play(s,p,h(p,V),loc(SlotType.BENCH,i),'bench-v','direct-engine-bench');if(a)return a;}
   if(x.heldMax&&x.mature){
    const hosts=mature(s,p).sort((a,b)=>Number(b!==p.active)-Number(a!==p.active)||(a.damage??0)-(b.damage??0)||nP(b)-nP(a));
    for(const z of hosts){const t=z===p.active?loc(SlotType.ACTIVE):loc(SlotType.BENCH,p.bench.indexOf(z));const a=play(s,p,h(p,MAX),t,'evolve:'+JSON.stringify(t),'direct-engine-evolve',{target:t.slot});if(a)return a;}
   }
   if(cards(p.deck).length>=2&&h(p,'Psychic Energy')&&p.bench.some(z=>pk(z)?.cardType?.includes(CardType.PSYCHIC))){
    for(const z of rows(p).filter(z=>full(z)===MAX&&!p.marker.hasMarker('UNDERWORLD_DOOR_MARKER',pk(z)))){
     const t=z===p.active?loc(SlotType.ACTIVE):loc(SlotType.BENCH,p.bench.indexOf(z));const a=emit(s,new UseAbilityAction(id,'Underworld Door',t),'door:'+JSON.stringify(t),'direct-engine-door');if(a)return a;
    }
   }
  }
  const a=old(s);
  if(a?.constructor.name==='PlayCardAction'){
   const c=cards(p.hand)[a.handIndex];
   if(c?.name==='Hilda')pending={kind:'hilda',target:MAX};
   if(c?.name==='Master Ball')pending={kind:'master',target:!x.core&&!x.heldV?V:x.mature&&!x.heldMax?MAX:CLEF};
  }
  return a;
 };
 return audit;
}
module.exports={entryGoal,installDirectEngine};
