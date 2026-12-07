'use strict';
// A source-side answer to Temple: original rank17 already contains
// Marshadow UNB. Spend its one-shot ability when it enables a plausible
// Electro Rain swing; do not assume an unavailable stadium replacement.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {visibleBurst}=require('./agent48-raichu-defense.cjs');
const cards=x=>Array.isArray(x)?x:(x?.cards??[]);
const pc=x=>x?.getPokemonCard?.();
const name=x=>pc(x)?.name;
function breakTemplePlan({stadium,source,discard,sourcePrizes,candidatePrizes,heldStadium,marshadowBench,marshadowHeld,marshadowDiscard,emptyBench,recovery}){
 if(stadium!=='Temple of Sinnoh')return null;
 const forecast=visibleBurst({source,discard,sourcePrizes,candidatePrizes});
 // Do not lose a one-use answer merely to re-enable a single nonlethal
 // unit; wait until a real recipient or distinct bomb partner is visible.
 if(!forecast||forecast.potential<3)return null;
 if(heldStadium)return {kind:'stadium',forecast};
 if(marshadowBench>=0)return {kind:'resetting-hole',forecast,index:marshadowBench};
 if(emptyBench>=0&&marshadowHeld)return {kind:'bench-marshadow',forecast,index:emptyBench};
 if(emptyBench>=0&&marshadowDiscard&&recovery)return {kind:'recover-marshadow',forecast};
 return null;
}
function installRaichuTempleBreak(agent,seat){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {UseAbilityAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {SelectOptionPrompt}=engine('game/store/prompts/select-option-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {StateUtils}=engine('game/store/state-utils');
 const id=seat===0?101:202,old=agent.decodeNextAction.bind(agent),audit=[];
 let tried=new Set(),turn=-1,pending=false;
 const isMarshadow=c=>c?.fullName==='Marshadow UNB';
 const target=i=>i<0?{player:PlayerType.ANY,slot:SlotType.BOARD,index:0}:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:i};
 agent.decodeNextAction=function(state){
  const p=state.players.find(x=>x.id===id),o=state.players.find(x=>x.id!==id);
  if(!p||!o)return old(state);
  if(turn!==state.turn){turn=state.turn;tried=new Set();pending=false;}
  const q=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof SelectOptionPrompt&&q.validate(0,state))return new ResolvePromptAction(q.id,0);
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    pending=false;const c=cards(q.cards).find(isMarshadow);
    if(c&&q.validate([c],state)){audit.push({kind:'recover-marshadow-target',turn:state.turn});return new ResolvePromptAction(q.id,[c]);}
   }
   return old(state);
  }
  if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return old(state);
  pending=false;
  const hand=p.hand.cards,stadium=StateUtils.getStadiumCard(state)?.name;
  if(stadium!=='Temple of Sinnoh')return old(state);
  const stadiumIndex=hand.findIndex(c=>['Sky Field','PokéStop'].includes(c.name));
  const mh=hand.findIndex(isMarshadow),mb=p.bench.findIndex(x=>isMarshadow(pc(x))),empty=p.bench.findIndex(x=>!pc(x));
  const recovery=hand.findIndex(c=>['Rescue Carrier','Rescue Stretcher'].includes(c.name));
  const plan=breakTemplePlan({stadium,source:[p.active,...p.bench].filter(pc).map(x=>({name:name(x),energy:cards(x.energies).map(c=>c.name)})),discard:cards(p.discard).map(c=>c.name),sourcePrizes:p.getPrizeLeft(),candidatePrizes:o.getPrizeLeft(),heldStadium:stadiumIndex>=0&&!tried.has('stadium'),marshadowBench:tried.has('resetting-hole')?-1:mb,marshadowHeld:mh>=0&&!tried.has('bench-marshadow'),marshadowDiscard:cards(p.discard).some(isMarshadow),emptyBench:empty,recovery:recovery>=0&&!tried.has('recover-marshadow')});
  if(!plan)return old(state);
  let a;
  if(plan.kind==='stadium')a=new PlayCardAction(id,stadiumIndex,target(-1));
  if(plan.kind==='resetting-hole')a=new UseAbilityAction(id,'Resetting Hole',target(plan.index));
  if(plan.kind==='bench-marshadow')a=new PlayCardAction(id,mh,target(plan.index));
  if(plan.kind==='recover-marshadow')a=new PlayCardAction(id,recovery,target(-1));
  tried.add(plan.kind);
  try{if(a&&agent.isValidAction(state,a)){audit.push({kind:plan.kind,turn:state.turn,forecast:plan.forecast});pending=plan.kind==='recover-marshadow';return a;}}catch{}
  return old(state);
 };
 return audit;
}
module.exports={breakTemplePlan,installRaichuTempleBreak};
